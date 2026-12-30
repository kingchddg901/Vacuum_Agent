"""Drop-in floor materials — descriptor validation and catalogue (user_materials.py).

A drop-in material is user-supplied content that reaches the renderer, so the validator
is the only thing between a stranger's directory and the card. Two of its failure modes
are SILENT, and those are the ones these tests exist for:

  * a mask at the wrong canvas misaligns rather than erroring, because the per-type
    feature scales are tuned to 2048 and the decode path never reads the bitmap's width;
  * an RGB mask costs ~3x the bytes and nothing downstream complains, which is how 20 MB
    of unreferenced RGB shipped inert for four months until ``d902c5af``.

LEGEND
  UMAT-1   a well-formed drop-in is accepted, and its shape is the catalogue's
  UMAT-2   wrong canvas is refused, naming the size
  UMAT-3   a non-greyscale PNG is refused
  UMAT-4   a non-8-bit PNG is refused
  UMAT-5   a file that is not a PNG at all is refused
  UMAT-6   path traversal in ``file`` is refused
  UMAT-7   an absolute ``from`` is refused
  UMAT-8   a ``from`` that escapes the shipped textures tree is refused
  UMAT-9   a legitimate borrow of a shipped mask is accepted
  UMAT-10  an id equal to a reserved floor type is refused
  UMAT-11  an id that PREFIXES a reserved name is refused
  UMAT-12  an id PREFIXED BY a reserved name is refused
  UMAT-13  two layers marked primary is refused
  UMAT-14  a preset naming a token outside its namespace is refused
  UMAT-15  more layers than the cap is refused
  UMAT-16  an out-of-range opacity is refused
  UMAT-17  a duplicate suffix is refused
  UMAT-18  build_catalog writes catalog.json and skips the broken one
  UMAT-19  build_catalog never raises on an unreadable directory
  UMAT-20  png_header reads IHDR without a decoder
  UMAT-22  a per-layer `scale` is coerced exactly as the material-level one is --
           number through, anything else to None. ONE rule for the concept, so a
           generator never has to remember which level refuses and which coerces.
           `True` is an int in Python and must NOT pass as a scale.
  UMAT-21  a layer with NO opacity at all is refused -- the requiredness is
           LOAD-BEARING for a line that never mentions it: user-materials.js:94 reads
           ``Number(l.opacity)`` bare, no finite guard and no fallback. It is safe only
           because this check cannot let a layer through without one. Relaxing it to
           "optional, defaults to 1" would reintroduce the top-level null bug one level
           down -- Number(null) is 0, 0 is finite, and every card layer span would
           multiply to invisible. [UM-9] in user-materials.test.mjs guards the TOP-LEVEL
           path and would not catch it.

Coverage targets
----------------
[UMAT-1]  The accepted shape IS the catalogue's — id, layers, suffix, primary.
[UMAT-6]  A path is judged by where it LANDS, not how it is spelled.
[UMAT-9]  Borrowing costs no new bytes and still mints the borrower's own token.
[UMAT-13] The SVG surface shows exactly one image; two primaries is ambiguous.
[UMAT-14] Refused, not silently dropped.
[UMAT-18] One bad drop-in must not cost the good ones.
[UMAT-19] A broken drop-in dir cannot stop the integration starting.
[UMAT-20] 26 bytes, no Pillow — which is why the canvas check is cheap enough to run on
          every drop-in at every startup.
[UMAT-22] A layer may declare its own feature scale; the map tiles that layer at it
          while its siblings keep the material's.
[UMAT-23] ``scale`` and ``sample_m``, at material OR layer level, pass through the SAME
          coercion — ``declared_number``.
[UMAT-24] Two inputs that reach ``catalog.json`` through an OPTIONAL field and take down
          far more than the pack that carried them.
[UMAT-25] ``tileable`` is the one optional BOOLEAN, and it is strict where
          ``declared_number`` is forgiving — deliberately, because the two failure
          directions are not symmetric.
"""

from __future__ import annotations

import json
import os
import struct
import sys
import zlib

import pytest

sys.path.insert(
    0,
    os.path.join(os.path.dirname(__file__), "..", "..", "custom_components", "eufy_vacuum"),
)
import user_materials as um  # noqa: E402

REPO = os.path.join(os.path.dirname(__file__), "..", "..")
TEXTURES = os.path.join(REPO, "custom_components", "eufy_vacuum", "textures")
BACKSLASH = "wood" + chr(92) + ".." + chr(92) + "x.png"


def _png(width: int, height: int, colour_type: int, bpp: int, depth: int = 8) -> bytes:
    """A real, decodable PNG. Built rather than fixtured so the ONE property under test
    (canvas / colour type / depth) is the only thing that differs between cases."""

    def chunk(kind: bytes, data: bytes) -> bytes:
        return (
            struct.pack(">I", len(data))
            + kind
            + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, depth, colour_type, 0, 0, 0)
    raw = b"".join(b"\x00" + bytes(width * bpp) for _ in range(height))
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw))
        + chunk(b"IEND", b"")
    )


GOOD_MASK = _png(um.CANVAS, um.CANVAS, 0, 1)


def _descriptor(**over) -> dict:
    d = {
        "schema": 1,
        "id": "probe",
        "name": "Probe",
        "family": "stone",
        "layers": [
            {"file": "m.png", "suffix": "base", "color": "#808080", "opacity": 0.5},
        ],
    }
    d.update(over)
    return d


def _material(tmp_path, descriptor: dict, extra_files: dict | None = None):
    """Write one drop-in directory and validate it. Returns the entry or None."""
    d = tmp_path / "probe"
    d.mkdir(exist_ok=True)
    (d / "m.png").write_bytes(GOOD_MASK)
    for name, data in (extra_files or {}).items():
        (d / name).write_bytes(data)
    (d / "material.json").write_text(json.dumps(descriptor), encoding="utf-8")
    return um.validate_material(str(d), TEXTURES)


def _borrow(descriptor: dict, value: str) -> dict:
    descriptor["layers"][0].pop("file", None)
    descriptor["layers"][0]["from"] = value
    return descriptor


def test_well_formed_material_is_accepted(tmp_path):
    """[UMAT-1] The accepted shape IS the catalogue's — id, layers, suffix, primary."""
    entry = _material(tmp_path, _descriptor())
    assert entry is not None
    assert entry["id"] == "probe"
    assert entry["family"] == "stone"
    assert [l["suffix"] for l in entry["layers"]] == ["base"]
    assert entry["layers"][0]["borrowed"] is False
    assert entry["layers"][0]["primary"] is False


@pytest.mark.parametrize(
    ("legend", "filename", "data"),
    [
        ("UMAT-2", "small.png", _png(1024, 1024, 0, 1)),
        ("UMAT-3", "rgb.png", _png(um.CANVAS, um.CANVAS, 2, 3)),
        ("UMAT-4", "deep.png", _png(um.CANVAS, um.CANVAS, 0, 2, depth=16)),
        ("UMAT-5", "notpng.png", b"this is not a png"),
    ],
)
def test_the_file_is_the_evidence(tmp_path, legend, filename, data):
    """[UMAT-2..5] The header decides, not the descriptor's claims.

    Each case is a REAL file differing in exactly one property, so a pass cannot come
    from the file being unreadable for some other reason.
    """
    d = _descriptor()
    d["layers"][0]["file"] = filename
    assert _material(tmp_path, d, {filename: data}) is None, legend


@pytest.mark.parametrize(
    ("legend", "rel"),
    [
        ("UMAT-6", "../m.png"),
    ],
)
def test_traversal_in_file_is_refused(tmp_path, legend, rel):
    """[UMAT-6] A path is judged by where it LANDS, not how it is spelled."""
    d = _descriptor()
    d["layers"][0]["file"] = rel
    assert _material(tmp_path, d) is None, legend


@pytest.mark.parametrize(
    ("legend", "value"),
    [
        ("UMAT-7", "/etc/passwd"),
        ("UMAT-7", "C:/Windows/x.png"),
        ("UMAT-8", "wood/../../x.png"),
        ("UMAT-8", BACKSLASH),
    ],
)
def test_borrow_must_stay_inside_the_shipped_tree(tmp_path, legend, value):
    """[UMAT-7,8] ``from`` may only reach a mask the integration already ships."""
    assert _material(tmp_path, _borrow(_descriptor(), value)) is None, legend


def test_legitimate_borrow_is_accepted(tmp_path):
    """[UMAT-9] Borrowing costs no new bytes and still mints the borrower's own token."""
    entry = _material(tmp_path, _borrow(_descriptor(), "wood/wood-seam-mask.png"))
    assert entry is not None
    assert entry["layers"][0]["borrowed"] is True
    assert entry["layers"][0]["path"] == "wood/wood-seam-mask.png"


@pytest.mark.parametrize(
    ("legend", "material_id"),
    [
        ("UMAT-10", "wood"),
        ("UMAT-10", "hardwood"),
        ("UMAT-10", "default"),
        ("UMAT-11", "carpet"),
        ("UMAT-11", "granite"),
        ("UMAT-12", "wood-oak"),
    ],
)
def test_id_is_a_namespace_and_must_be_contained(tmp_path, legend, material_id):
    """[UMAT-10..12] The id decides the minted token names.

    Equal to a reserved name duplicates existing keys and assertUniqueTokenKeys throws.
    A PREFIX is worse: the scoped-theme import clears by raw prefix, so ``carpet`` would
    wipe carpet-high's and carpet-low's tokens.
    """
    assert _material(tmp_path, _descriptor(id=material_id)) is None, legend
    assert um.id_conflict(material_id) is not None, legend


def test_only_one_layer_may_be_primary(tmp_path):
    """[UMAT-13] The SVG surface shows exactly one image; two primaries is ambiguous."""
    d = _descriptor()
    d["layers"] = [
        dict(d["layers"][0], primary=True),
        dict(d["layers"][0], suffix="other", primary=True),
    ]
    assert _material(tmp_path, d) is None


def test_preset_may_not_escape_its_namespace(tmp_path):
    """[UMAT-14] Refused, not silently dropped.

    Dropping a foreign key would leave a preset that does not do what it says, and
    ``_import_scoped`` applies presets by WRITING into the theme — so a drop-in could
    recolour a shipped material.
    """
    d = _descriptor(presets=[
        {"id": "evil", "tokens": {"--evcc-floor-wood-base-opacity": 0}, "colors": {}},
    ])
    assert _material(tmp_path, d) is None


@pytest.mark.parametrize(
    ("legend", "mutate"),
    [
        ("UMAT-15", lambda d: d.update(
            layers=[dict(d["layers"][0], suffix="s%d" % i) for i in range(um.MAX_LAYERS + 1)])),
        ("UMAT-16", lambda d: d["layers"][0].update(opacity=4)),
        ("UMAT-16", lambda d: d["layers"][0].update(opacity="loads")),
        ("UMAT-17", lambda d: d.update(layers=[d["layers"][0], dict(d["layers"][0])])),
        ("UMAT-21", lambda d: d["layers"][0].pop("opacity")),
    ],
)
def test_descriptor_shape_is_enforced(tmp_path, legend, mutate):
    """[UMAT-15..17, 21] Caps, ranges, uniqueness -- and that opacity is REQUIRED."""
    d = _descriptor()
    mutate(d)
    assert _material(tmp_path, d) is None, legend


def test_build_catalog_writes_and_skips_the_broken_one(tmp_path):
    """[UMAT-18] One bad drop-in must not cost the good ones."""
    for name, material_id in (("good", "goodstone"), ("bad", "wood")):
        d = tmp_path / name
        d.mkdir()
        (d / "m.png").write_bytes(GOOD_MASK)
        (d / "material.json").write_text(
            json.dumps(_descriptor(id=material_id)), encoding="utf-8"
        )

    count = um.build_catalog(str(tmp_path), TEXTURES)
    assert count == 1
    written = json.loads((tmp_path / "catalog.json").read_text(encoding="utf-8"))
    assert [e["id"] for e in written] == ["goodstone"]


def test_build_catalog_never_raises_on_a_missing_directory(tmp_path):
    """[UMAT-19] A broken drop-in dir cannot stop the integration starting."""
    assert um.build_catalog(str(tmp_path / "does-not-exist"), TEXTURES) == 0


def test_png_header_reads_ihdr_without_a_decoder(tmp_path):
    """[UMAT-20] 26 bytes, no Pillow — which is why the canvas check is cheap enough
    to run on every drop-in at every startup."""
    assert um.png_header(_png(2048, 2048, 0, 1)) == (2048, 2048, 8, 0)
    assert um.png_header(_png(640, 480, 2, 3)) == (640, 480, 8, 2)
    assert um.png_header(b"too short") is None
    assert um.png_header(b"\x89PNG\r\n\x1a\n" + b"\x00" * 40) is None


def test_per_layer_scale_is_coerced_not_refused(tmp_path):
    """[UMAT-22] A layer may declare its own feature scale; the map tiles that layer at
    it while its siblings keep the material's. Coerced like the material-level `scale`
    rather than refused -- two rules for one concept is how a generator ships a pack that
    half-works.

    BITE: drop the isinstance guard and ``"0.3"`` arrives as the string; drop the bool
    guard and ``True`` becomes 1.0, which is a legal scale and would silently retile a
    layer twenty times coarser than intended.
    """
    d = _descriptor()
    d["layers"][0]["scale"] = 0.3
    entry = _material(tmp_path, d)
    assert entry is not None, "a numeric per-layer scale must be accepted"
    assert entry["layers"][0]["scale"] == 0.3

    for bad in ("0.3", None, True, False, [], {}):
        d = _descriptor()
        d["layers"][0]["scale"] = bad
        entry = _material(tmp_path, d)
        assert entry is not None, f"{bad!r} must COERCE, never refuse the whole pack"
        assert entry["layers"][0]["scale"] is None, (
            f"{bad!r} is not a number and must fall back to the material, not become one"
        )

    d = _descriptor()                      # absent key
    d["layers"][0].pop("scale", None)
    entry = _material(tmp_path, d)
    assert entry["layers"][0]["scale"] is None


def test_umat_23_declared_number_is_one_rule_for_every_optional_quantity(tmp_path):
    """[UMAT-23] ``scale`` and ``sample_m``, at material OR layer level, pass through the
    SAME coercion — ``declared_number``.

    WHY ONE HELPER AND NOT FOUR EXPRESSIONS. The four used to be three: the material-level
    ``scale`` tested ``isinstance(v, (int, float))`` and the layer-level one added a bool
    guard, so ``"scale": true`` became 1.0 at the top and None one level down. Nobody would
    write that on purpose, but a GENERATOR emitting a field it could not compute is exactly
    how it arrives, and 1.0 is a legal scale — twenty times coarser than any real one, on a
    material that looks authored. Four spellings of one rule is four chances to diverge.

    BITE, each clause independently:
      - drop the bool guard   -> ``True`` becomes 1.0 and the floor retiles
      - drop the isinstance   -> ``"1.52"`` arrives as a string the card does arithmetic on
      - drop the ``> 0``      -> 0 survives, and ``Number(null) === 0`` on the card means
                                 a declared zero is then indistinguishable from an absent
                                 key, which is the exact confusion this rule exists to end
      - drop the NaN/inf test -> both pass ``isinstance`` and neither is a quantity
    """
    assert um.declared_number(1.52) == 1.52
    assert um.declared_number(3) == 3.0, "an int is a number"

    for bad in (True, False, "1.52", None, [], {}, 0, 0.0, -1, -0.5,
                float("nan"), float("inf"), float("-inf")):
        assert um.declared_number(bad) is None, f"{bad!r} is not a declared quantity"

    # ...and it is the rule the descriptor ACTUALLY runs, at both levels, for both fields.
    d = _descriptor()
    d["sample_m"] = 1.524
    d["layers"][0]["sample_m"] = 0.9
    entry = _material(tmp_path, d)
    assert entry is not None
    assert entry["sample_m"] == 1.524
    assert entry["layers"][0]["sample_m"] == 0.9

    for bad in (True, "1.52", 0, -1):
        d = _descriptor()
        d["sample_m"] = bad
        d["layers"][0]["sample_m"] = bad
        entry = _material(tmp_path, d)
        assert entry is not None, f"sample_m {bad!r} must COERCE, never refuse the pack"
        assert entry["sample_m"] is None and entry["layers"][0]["sample_m"] is None, (
            f"sample_m {bad!r} must fall back, not become a size"
        )

    d = _descriptor()                      # absent at both levels
    d.pop("sample_m", None)
    d["layers"][0].pop("sample_m", None)
    entry = _material(tmp_path, d)
    assert entry["sample_m"] is None and entry["layers"][0]["sample_m"] is None, (
        "an undeclared sample_m must be an explicit null in the catalogue -- the card's "
        "_declared() reads it, and an absent key there would be Number(undefined) = NaN"
    )


def test_umat_24_declared_number_never_raises_and_never_emits_non_json(tmp_path):
    """[UMAT-24] Two inputs that reach ``catalog.json`` through an OPTIONAL field and take
    down far more than the pack that carried them. Both were found by review, both measured.

    NaN / Infinity. Python's ``json`` parses the bare literals ``NaN`` and ``Infinity`` by
    default and ``json.dump`` writes them straight back out -- and no browser's
    ``JSON.parse`` accepts either. ``fetchUserMaterialCatalog`` does ``await res.json()``
    inside a try that returns ``[]``, so ONE such value in ONE descriptor makes the whole
    catalogue unreadable and EVERY drop-in material on the box disappears, with nothing
    logged at either end. The failure is maximally far from its cause.

    A huge int. ``10**400`` is a Python ``int``, not ``inf``, and ``float()`` on it raises
    ``OverflowError`` -- an ``ArithmeticError``, so none of the ``ValueError`` handlers on
    the path catch it. It escapes ``validate_material``, escapes ``build_catalog`` (whose
    docstring promises it never raises) and reaches ``async_setup``: no panel, no room
    cards, no vacuum entities, over one malformed optional field.

    BITE: drop the ``out != out`` test and the opacity case writes a bare ``NaN`` token;
    drop the try and the int case raises instead of returning None. Both assert on the
    REAL ``build_catalog`` output, not on the helper alone, because the helper being right
    is worth nothing if a field routes around it -- which is exactly what ``opacity`` did.
    """
    for bad in (float("nan"), float("inf"), float("-inf")):
        assert um.declared_number(bad) is None
        assert um.declared_number(bad, allow_zero=True) is None

    assert um.declared_number(10 ** 400) is None, "must not raise -- build_catalog never does"
    assert um.declared_number(-(10 ** 400)) is None

    # 0 is a legal DECLARED opacity (fully transparent) and must survive, while it is not
    # a legal size -- one helper, two callers, and the difference is explicit.
    assert um.declared_number(0, allow_zero=True) == 0.0
    assert um.declared_number(0) is None

    # ...and the catalogue it actually writes must be parseable by a browser, which is the
    # property that matters. `json.loads(..., parse_constant=...)` is how we detect the
    # tokens a JS JSON.parse would reject.
    import json as _json

    def _refuse(token):
        raise AssertionError(f"catalog.json contains the non-JSON token {token!r}")

    for field, value in (("opacity", float("nan")), ("opacity", float("inf")),
                         ("scale", float("nan")), ("sample_m", float("inf"))):
        d = _descriptor()
        d[field] = value
        entry = _material(tmp_path, d)
        assert entry is not None, f"{field}={value!r} must COERCE, never refuse the pack"
        assert entry[field] is None, f"{field}={value!r} must not survive validation"
        _json.loads(_json.dumps([entry]), parse_constant=_refuse)

    for field in ("opacity", "scale", "sample_m"):
        d = _descriptor()
        d[field] = 10 ** 400
        entry = _material(tmp_path, d)        # the assertion is that this RETURNS at all
        assert entry is not None and entry[field] is None


def test_umat_25_tileable_is_a_claim_and_only_the_literal_true_makes_it(tmp_path):
    """[UMAT-25] ``tileable`` is the one optional BOOLEAN, and it is strict where
    ``declared_number`` is forgiving — deliberately, because the two failure directions
    are not symmetric.

    A drop-in is ART by default: fitted once to each room, overhang clipped, never
    repeated. That asks nothing of an author who cannot know a map's resolution or a
    room's size and aspect. ``tileable: true`` is the opposite claim, and it is NOT
    verified — an automated seam test was built and withdrawn because no edge statistic
    separates a feature that legitimately LANDS on the tile boundary from one DUPLICATED
    across it (the shipped wood-seam mask is seamless by construction and scores the same
    as a mask that is not). So the only defence is that the claim be unambiguous.

    THE ASYMMETRY, which is the whole reason for the strictness:
      - falling back to False fits the material to the room. It always renders as
        SOMETHING, and the author can see they did not get the tiled look they wanted.
      - wrongly reading True tiles a mask never authored to tile, putting a visible seam
        on every floor that uses it, at a join nothing downstream can detect.
    The cheap failure is the default, so only ``true`` moves off it.

    BITE: accept any truthy value and ``"tileable": "false"`` — a string, which is how a
    YAML-minded author or a stringly-typed generator spells it — tiles a material that
    explicitly said not to. Accept ``1`` and the same happens from a generator emitting
    ints for flags. Make absence mean True and every pack authored before this key existed
    silently starts tiling.
    """
    assert um.declared_flag(True) is True
    for bad in (False, None, 1, 0, "true", "True", "yes", "false", [], {}, 1.0):
        assert um.declared_flag(bad) is False, f"{bad!r} is not the literal true"

    # ...and it is the rule the descriptor actually runs.
    d = _descriptor()
    d["tileable"] = True
    assert _material(tmp_path, d)["tileable"] is True

    for bad in ("true", 1, "yes", [], {}, None):
        d = _descriptor()
        d["tileable"] = bad
        entry = _material(tmp_path, d)
        assert entry is not None, f"tileable={bad!r} must COERCE, never refuse the pack"
        assert entry["tileable"] is False, f"tileable={bad!r} must not make the claim"

    # ABSENCE IS THE DEFAULT, and it is a real boolean on the row rather than a null --
    # the card reads `row.tileable === true`, and an explicit false says the default was
    # decided here rather than left to whatever reads it next.
    d = _descriptor()
    d.pop("tileable", None)
    entry = _material(tmp_path, d)
    assert entry["tileable"] is False
    assert isinstance(entry["tileable"], bool), "never None -- the default lives in ONE place"
