var Yt=class{constructor(o){this.card=o}sync(o){return this.card=o,this}};var ko={"common.list_separator":", ","common.cancel":"Cancel","common.close":"Close","common.percent_value":"{percent}%","common.seconds_short":"{seconds}s","common.service_failed":"Could not complete {service} \u2014 the vacuum may not have received it","common.service_refused":"Could not complete this \u2014 {reason}","common.confirm":"Confirm","common.delete":"Delete","common.edit":"Edit","common.no":"No","common.ok":"OK","common.off":"Off","common.on":"On","common.rename":"Rename","common.reset":"Reset","common.save":"Save","common.saving":"Saving\u2026","common.yes":"Yes","service_reasons.job_in_progress":"A cleaning job is already in progress.","service_reasons.job_paused":"A tracked job is currently paused. Resume or cancel it before starting a new one.","service_reasons.onboarding_required":"Some enabled rooms still need a floor type confirmed before cleaning can start.","service_reasons.all_selected_rooms_blocked":"All selected rooms are currently blocked.","service_reasons.vacuum_missing":"The vacuum entity is unavailable.","service_reasons.map_mismatch":"This run was recorded on a different map. Switch to that map, then retry.","service_reasons.no_active_custom_layout":"Pick or create a custom layout before saving this.","service_reasons.unreadable_image_dimensions":"That image's dimensions could not be read. Try re-exporting it as a PNG.","service_reasons.theme_not_found":"That theme could not be found \u2014 it may have been deleted.","service_reasons.empty_draft":"There are no unsaved changes to save.","service_reasons.invalid_payload":"That import file isn't in a format this card understands.","service_reasons.missing_theme":"That import file doesn't contain theme data.","service_reasons.missing_name":"The imported theme needs a name.","service_reasons.invalid_tokens":"The imported theme's token values aren't formatted correctly.","service_reasons.invalid_colors":"The imported theme's color values aren't formatted correctly.","service_reasons.invalid_alpha":"The imported theme's alpha values aren't formatted correctly.","service_reasons.missing_vacuum":"No vacuum is selected for this card.","service_reasons.empty_scope":"No floor types were selected to replace.","service_reasons.no_active_theme":"This vacuum has no active theme to update.","service_reasons.unknown":"This action was refused ({reason}).","card_editor.vacuum_label":"Vacuum","card_editor.pick_vacuum":"Select a vacuum\u2026","card_editor.language_label":"Display language","card_editor.language_auto":"Auto (follow Home Assistant)","card_editor.language_hint":"Overrides the language for this card only.","language.button_title":"Language","font.heading":"Typeface","font.default":"Default","font.opendyslexic":"OpenDyslexic","language.heading":"Display language","language.auto":"Auto (follow Home Assistant)","language.auto_draft_note":"{lang} is still a draft, so Auto shows English \u2014 pick it below to use it.","vocab.clean_mode.vacuum":"Vacuum","vocab.clean_mode.mop":"Mop","vocab.clean_mode.vacuum_mop":"Vacuum and mop","vocab.clean_mode.vacuum_then_mop":"Vacuum, then mop","vocab.clean_mode.vacuum_and_mop":"Vacuum and mop","vocab.clean_mode.vacuum_plus_mop":"Vacuum and mop","vocab.clean_mode.mop_and_vacuum":"Vacuum and mop","vocab.fan_speed.quiet":"Quiet","vocab.fan_speed.gentle":"Gentle","vocab.fan_speed.balanced":"Balanced","vocab.fan_speed.standard":"Standard","vocab.fan_speed.boost":"Boost","vocab.fan_speed.turbo":"Turbo","vocab.fan_speed.max":"Max","vocab.fan_speed.boost_iq":"BoostIQ","vocab.fan_speed.boostiq":"BoostIQ","vocab.dreame.fan_speed.turbo":"Max","vocab.dreame.fan_speed.strong":"Intense","vocab.water_level.off":"Off","vocab.water_level.low":"Low","vocab.water_level.medium":"Medium","vocab.water_level.high":"High","vocab.water_level.slightly_dry":"Slightly Dry","vocab.water_level.moist":"Moist","vocab.water_level.wet":"Wet","vocab.water_level.unknown":"Unknown","vocab.water_level.unavailable":"Unavailable","vocab.water_level.quiet":"Quiet","vocab.water_level.automatic":"Automatic","vocab.water_level.auto":"Auto","vocab.water_level.strong":"Strong","vocab.clean_intensity.quick":"Quick","vocab.clean_intensity.narrow":"Narrow","vocab.clean_intensity.deep":"Deep","vocab.clean_intensity.normal":"Normal","vocab.clean_intensity.standard":"Standard","vocab.clean_intensity.intensive":"Intensive","vocab.clean_intensity.fast":"Fast","vocab.path_type.standard":"Standard","vocab.path_type.deep":"Deep","vocab.path_type.deep_plus":"Deep+","base_station.action_available":"Action available","base_station.action_dry_mop":"Dry Mop","base_station.action_empty_dust":"Empty Dust","base_station.action_stop_drying":"Stop Drying","base_station.action_unavailable":"Action unavailable","base_station.action_wash_mop":"Wash Mop","base_station.activity_dry_start":"Dry Start","base_station.activity_dust_empty":"Dust Empty","base_station.activity_mop_wash":"Mop Wash","base_station.activity_subtitle":"Last known dock service activity","base_station.activity_title":"Recent Dock Activity","base_station.dock_actions_subtitle":"Backend-gated dock controls","base_station.dock_actions_title":"Dock Actions","pause_timeout.minutes_short":"{minutes} min","base_station.no_activity_yet":"No activity yet","pause_timeout.subtitle":"Default pause timeout used when a run is paused","pause_timeout.title":"Pause Timeout","base_station.recorded_count":{other:"{count} recorded"},"base_station.stat_after_job":"After Job","base_station.stat_dock_status":"Dock Status","base_station.stat_docked":"Docked","base_station.stat_job_use":"Job Use","base_station.stat_lifecycle":"Lifecycle","base_station.stat_station_water":"Station Water","base_station.stat_tank_now":"Tank Now","base_station.stat_task":"Task","base_station.state_ready":"Ready","base_station.state_running":"Running...","base_station.state_unavailable":"Unavailable","base_station.station_status_subtitle":"Dock, lifecycle, and robot task state","base_station.station_status_title":"Station Status","base_station.unknown":"Unknown","base_station.updated_prefix":"Updated {timestamp}","base_station.water_subtitle":"Current dock water plus projected post-job tank level","base_station.water_title":"Water","bind_pause_timeout.auto_cancel_disabled":"Auto-cancel disabled","bind_pause_timeout.could_not_save":"Could not save pause timeout","bind_base_station.dock_action_failed":"Dock action failed ({action})","bind_base_station.dock_action_sent":"Dock action sent","bind_base_station.dust_empty_sent":"Dust empty sent","bind_base_station.mop_dry_sent":"Mop dry sent","bind_base_station.mop_wash_sent":"Mop wash sent","bind_pause_timeout.set":"Pause timeout set to {minutes} min","bind_base_station.stop_drying_sent":"Stop drying sent","setup.subtab_steps":"Setup steps","setup.subtab_system":"System","system.subtitle":"Every value Vacuum Agent reads from your vacuum, and how it was chosen. If a row names the wrong entity, the reading it feeds will be wrong too.","system.empty":"No entity bindings yet \u2014 the dashboard snapshot has not arrived.","system.col_role":"Reads","system.col_entity":"Entity","system.col_value":"Now","system.col_source":"Chosen by","system.col_change":"Change","system.pick_auto":"Automatic","system.pick_clear":"Clear \u2014 back to automatic","system.no_value":"no reading","system.unresolved":"not found","system.rejected":"Also matched","system.source_derived":"Name match","system.source_unknown":"Not recorded","system.source_object_id":"Vacuum name","system.source_translation_key":"Provided by the integration","system.source_state_class":"Measurement type","system.source_magnitude":"Value comparison","system.source_override":"Your choice","system.source_device_sibling":"Found on the vacuum's device","system.source_config_entry_sibling":"Found in the vacuum's integration","system.source_declared_rescue":"Renamed \u2014 matched by suffix","system.reason_disabled":"disabled in Home Assistant","system.reason_absent":"not found","system.reason_registered_no_state":"no reading yet","system.reason_override_unresolved":"your chosen entity is missing","bind_external_jobs.confirm_failed_detail":"Confirm failed: {detail}","bind_external_jobs.confirm_failed_retry":"Confirm failed \u2014 please try again.","bind_external_jobs.pick_room_every_panel":"Pick a room for every panel before confirming.","bind_external_jobs.resegment_failed_detail":"Re-segment failed: {detail}","bind_external_jobs.resegment_failed_retry":"Re-segment failed \u2014 please try again.","bind_maintenance.could_not_reset":"Could not reset {label}","bind_maintenance.could_not_save_interval":"Could not save interval","bind_maintenance.interval_saved":"Interval saved ({value}h)","bind_maintenance.maintenance_reset_saved":"Maintenance reset saved","bind_maintenance.replacement_reset_sent":"Replacement reset sent","bind_map.analysis_failed":"Analysis failed","bind_map.could_not_delete_variant_image":"Could not delete {variant} image","bind_map.could_not_prepare_image":"Could not prepare the image for upload","bind_map.could_not_save_map_image":"Couldn't save the map image \u2014 try right-click \u2192 Save image on the map.","bind_map.delete_failed":"Delete failed","bind_map.map_image_still_loading":"Map image still loading \u2014 wait for the live map to appear, then save again (or upload a backdrop).","bind_map.no_active_live_map_layout":"No active Live-map layout found","bind_map.no_active_map":"No active map found","bind_map.save_failed":"Save failed","bind_map.save_failed_reason":"Save failed: {reason}","bind_map.variant_image_deleted":"{variant} image deleted","bind_map.image_too_large":"Image too large even after resizing \u2014 please pick a smaller image.","bind_map.upload_failed_generic":"Upload failed","bind_room_editor.save_rejected":"That change was rejected and has not been saved.","bind_room_access.release_dock_clears_graph":{one:"Releasing the dock room clears the access graph for this map, including the links on 1 room. Basic cleaning still works. Continue?",other:"Releasing the dock room clears the access graph for this map, including the links on {count} rooms. Basic cleaning still works. Continue?"},"bind_room_access.backend_rejected_graph":"The backend rejected this room access graph.","bind_room_access.failed_to_save":"Failed to save room access. Check Home Assistant logs for details.","bind_room_editor.choose_custom_profile_key":`Choose a custom profile key:

{choiceText}`,"bind_room_editor.confirm_delete_profile":"Delete {label}? This cannot be undone.","bind_room_editor.confirm_overwrite_profile":"Overwrite {target} with this room's current settings?","bind_room_editor.default_custom_profile_label":"Custom Room Profile","bind_room_editor.failed_delete_profile":"Failed to delete room profile.","bind_room_editor.profile_already_removed":"That profile was already removed.","bind_room_editor.failed_overwrite_profile":"Failed to overwrite room profile.","bind_room_editor.failed_rename_profile":"Failed to rename room profile.","bind_room_editor.failed_save_profile":"Failed to save room profile.","bind_room_editor.label_required":"A room profile label is required.","bind_room_editor.rename_key_prompt":"Optional: enter a new backend profile key.","bind_room_editor.rename_label_prompt":"Enter the new display label for this room profile:","bind_room_editor.save_new_profile_prompt":"Save current room settings as a new profile. Enter a display label:","bind_room_rules.backend_rejected_rule":"The backend rejected this rule.","bind_room_rules.failed_to_save_rule":"Failed to save rule. Check Home Assistant logs.","bind_rooms.cancel_sent":"Cancel sent \u2014 returning to dock","bind_rooms.chip_title":"Click for settings - Double-click for estimate - Hold to remove from queue","bind_rooms.could_not_retry_missed":"Could not retry missed rooms","bind_rooms.locate_sent":"Locate sent \u2014 listen for the chirp","bind_rooms.queue_cleared":"Queue cleared","bind_rooms.requeued_missed":{one:"Re-queued {count} missed room",other:"Re-queued {count} missed rooms"},"bind_run_profiles.break_needs_group":"Add a room group first \u2014 a charge or wait needs one before and after it.","bind_run_profiles.capture_no_rooms":"Enable some rooms first, then add them as a group.","bind_run_profiles.confirm_delete":'Delete run profile "{name}"?',"bind_run_profiles.enter_name":"Enter a name for the run profile.","bind_run_profiles.no_mop_mode":"This vacuum doesn't report a mop mode, so it can't mop after vacuuming.","bind_run_profiles.steps_need_group":"A run needs at least one group of rooms to clean.","bind_run_profiles.steps_preserved":"Kept the saved room sequence. Open Run steps to change what this profile runs.","bind_run_profiles.unable_apply":"Unable to apply run profile.","bind_run_profiles.unable_delete":"Unable to delete run profile.","bind_run_profiles.unable_overwrite":"Unable to overwrite run profile.","bind_run_profiles.unable_run":"Unable to run run profile.","bind_run_profiles.unable_save":"Unable to save run profile.","bind_saved_zones.bad_geometry":"This zone has no valid area to clean.","bind_saved_zones.clean_failed":"Couldn't clean the selected zones \u2014 check the count and size.","bind_saved_zones.cleaning_selected":{one:"Cleaning {count} zone\u2026",other:"Cleaning {count} zones\u2026"},"bind_saved_zones.confirm_delete":'Delete saved zone "{name}"?',"bind_saved_zones.map_not_active":"That zone belongs to a different map \u2014 switch to its map first.","bind_saved_zones.name_prompt":'Name this zone (e.g. "the couch"):',"bind_saved_zones.no_zones":"No zones to clean.","bind_saved_zones.nothing_drawn":"Draw a box on the map first.","bind_saved_zones.refile_failed":"Couldn't move the zone.","bind_saved_zones.rename_failed":"Couldn't rename the zone.","bind_saved_zones.rename_prompt":"New name for this zone:","bind_saved_zones.renamed":'Renamed to "{name}".',"bind_saved_zones.save_failed":"Couldn't save the zone.","bind_saved_zones.saved":'Saved "{name}".',"bind_saved_zones.unable_delete":"Unable to delete the saved zone.","bind_saved_zones.zone_not_found":"That saved zone no longer exists.","bind_setup.failed_add_vacuum":"Failed to add vacuum: {error}","bind_setup.failed_delete_map":"Failed to delete map: {error}","bind_setup.failed_delete_map_plain":"Failed to delete map.","bind_setup.failed_force_remove_room":"Failed to force-remove room: {error}","bind_setup.failed_import_map":"Failed to import map: {error}","bind_setup.failed_load_rooms":"Failed to load rooms: {error}","bind_setup.failed_reconcile_dismiss":"Failed to dismiss reconciliation: {error}","bind_setup.failed_reconcile_update":"Failed to update saved rooms: {error}","bind_setup.failed_adopt_room":"Failed to add room: {error}","bind_setup.failed_reject_room":"Failed to reject room: {error}","bind_setup.failed_rename_panel":"Failed to rename panel: {error}","bind_setup.failed_save_rooms":"Failed to save rooms: {error}","bind_setup.failed_set_map_camera":"Failed to set live map camera: {error}","bind_setup.map_camera_cleared":"Live map camera cleared","bind_setup.map_camera_set":"Live map camera set","bind_setup.map_delete_failed":"Map delete failed","bind_setup.map_deleted":"Map deleted","bind_setup.panel_renamed":"Panel renamed \u2014 refresh to update the sidebar","bind_setup.reconciliation_dismissed":"Dismissed \u2014 the same review can resurface if the map changes again","bind_theme.confirm_overwrite_theme":"Overwrite {target} with your unsaved changes? {target}'s other settings will stay as they are.","bind_theme.copied":"Copied!","bind_theme.copy":"Copy","bind_theme.delete_theme_confirm":'Delete theme "{themeId}"?',"bind_theme.discard_draft_confirm":"Discard your unsaved theme edits?","bind_theme.enter_new_theme_name":"Enter a name for your new theme:","bind_theme.failed_export_theme":"Failed to export theme: {error}","bind_theme.failed_import_file":'Failed to import "{fileName}": {error}',"bind_theme.import_failed":"Import failed: {reason}.","bind_theme.import_rejected_keys":{one:"Imported, but {count} setting wasn't recognised and was skipped: {keys}",other:"Imported, but {count} settings weren't recognised and were skipped: {keys}"},"bind_theme.invalid_json":"That isn't valid JSON \u2014 check the pasted text.","bind_theme.no_active_theme_download":"No active theme to download.","bind_theme.no_active_theme_export":"No active theme to export.","bind_theme.no_customised_floor_settings":'This theme has no customised "{type}" floor settings to export. Adjust and Save the {type} tokens first.',"bind_theme.no_recognised_floor_types":"{sourceLabel} has no floor types this version recognises","bind_theme.paste_theme_first":"Paste a theme export first.","bind_theme.pick_floor_type_export":"Pick a floor type to export.","bind_theme.pick_preset_apply":"Pick a preset to apply.","bind_theme.pasted_source_label":"the pasted theme","bind_theme.preset_source_label":"the {name} preset","bind_theme.replace_floor_types_confirm":`

This overwrites those types. Continue?`,"bind_theme.replace_floor_types_intro":`Replace these floor types on the active theme:
  {known}`,"bind_theme.replace_floor_types_skipped":`

Skipped \u2014 unsupported in this version:
  {unknown}`,"bind_theme.replaced_floor_types":"Replaced {known} from {sourceLabel}.","bind_theme.select_ctrl_c":"Select + Ctrl+C","bind_theme.send_failed_see_logs":"Failed \u2014 see logs","bind_theme.send_to_ha":"Send to HA","bind_theme.sending":"Sending\u2026","bind_theme.sent_to_ha":"Sent to HA \u2713","bind_theme.skipped_suffix":" Skipped: {unknown}.","bind_theme.theme_imported_from":"Theme imported from {fileName}.","bind_theme.unsupported_suffix":" (unsupported: {unknown}).","bind_theme.values_clamped_suffix":" {corrected} value(s) clamped to range.","external_jobs.back":"Back","external_jobs.blocked":{one:"{count} room doesn't match the picked area \u2014 re-pick, or keep anyway.",other:"{count} rooms don't match the picked area \u2014 re-pick, or keep anyway."},"external_jobs.capped_message":"Capped to the detectable room count.","external_jobs.card_rooms":{one:"~{count} room",other:"~{count} rooms"},"external_jobs.card_segments":{one:"{count} segment",other:"{count} segments"},"external_jobs.clean_mode_unknown":"?","external_jobs.confirm":"Confirm","external_jobs.count_hint":"set the room count, or split / merge below","external_jobs.detected_rooms":{one:"Detected <strong>{count}</strong> room. Merge any over-split before continuing.",other:"Detected <strong>{count}</strong> rooms. Merge any over-split before continuing."},"external_jobs.discard":"Discard","external_jobs.edge_mop":"Edge mop?","external_jobs.edge_mop_hint":"not detected \u2014 please set","external_jobs.empty":"No app-started runs awaiting review. Start a clean from {appPhrase} and the run will appear here to confirm which rooms it cleaned.","external_jobs.empty_app_branded":"the {brand} app","external_jobs.empty_app_generic":"your robot's app","external_jobs.first_room":"First room","external_jobs.keep_anyway":"Keep anyway","external_jobs.merge_up":"Merge up","external_jobs.merged_label":"merged","external_jobs.merged_label_uncertain":"merged \xB7 uncertain","external_jobs.mode":"Mode","external_jobs.mode_mop":"Mop","external_jobs.mode_vacuum":"Vacuum","external_jobs.mode_vacuum_mop":"Vac & Mop","external_jobs.next_name_rooms":"Next: name rooms","external_jobs.passes":"Passes","external_jobs.pick_another_room":"\u2026 pick another room","external_jobs.review":"Review","external_jobs.room_n":"Room {n}","external_jobs.rooms_label":"Rooms","external_jobs.seg_n":"seg {n}","external_jobs.segments_merged":{other:"{count} segments merged"},"external_jobs.setting_cleaning_path":"Cleaning Path","external_jobs.setting_suction":"Suction","external_jobs.setting_water":"Water","external_jobs.split_here":"Split here","external_jobs.split_here_uncertain":"Split here \xB7 uncertain","external_jobs.split_label":"split here","external_jobs.split_label_uncertain":"split here \xB7 uncertain","external_jobs.subtab_external":"External Jobs","external_jobs.subtab_external_count":"External Jobs ({count})","external_jobs.subtab_history":"Learning History","external_jobs.unknown_time":"Unknown time","external_jobs.suggested_tag":"suggested","external_jobs.suggested_hint":"Our best guess from where the robot went. Tap to accept it, or pick another room.","external_jobs.pick_required":"pick one","external_jobs.rooms_unassigned":{one:"1 room still needs picking",other:"{count} rooms still need picking"},"external_jobs.which_room":"Which room?","external_jobs.wizard_phase_count":"how many rooms?","external_jobs.wizard_phase_name":"name each room","external_jobs.wizard_step_of":"Step {step} of 2 \u2014 {phase}","external_jobs.wizard_title":"Review app-started run","learning.all_rooms_complete":"All rooms complete","learning.battery_finish_rooms":"May need to recharge to finish remaining rooms","learning.battery_mid_job":"May need to recharge mid-job","learning.battery_recharged":"Recharge occurred during job","learning.charging_delta":"{delta}% to go","learning.charging_from":"from {from}%","learning.charging_to":"Charging to {target}%","learning.charging_to_eta":"Charging to {target}% \xB7 ~{eta} left","learning.waiting":"Waiting \xB7 ~{remaining} left","learning.cleaning_zone":"Cleaning zone: {names}","learning.cleaning_zone_eta":"Cleaning zone: {names} \xB7 ~{eta} left","learning.chip_mop_only":{one:"{count} mop-only room",other:"{count} mop-only rooms"},"learning.chip_vacuum_mop":{one:"{count} vacuum + mop room",other:"{count} vacuum + mop rooms"},"learning.chip_vacuum_only":{one:"{count} vacuum-only room",other:"{count} vacuum-only rooms"},"learning.chip_wash_cycle":{one:"{count} wash cycle",other:"{count} wash cycles"},"learning.chip_water":"~{ml} water","learning.cleaning_complete":"Cleaning Complete","learning.cleaning_room":"Cleaning {room}","learning.confidence_high":"High","learning.confidence_high_job":"High confidence","learning.confidence_job_suffix":"{label} confidence","learning.confidence_low":"Low","learning.confidence_low_job":"Low confidence","learning.confidence_medium":"Medium","learning.confidence_medium_job":"Medium confidence","learning.dismiss":"Dismiss","learning.dismiss_aria":"Dismiss","learning.done_at":"Done at {time}","learning.done_by":"done by {time}","learning.estimate_queue_first":"Queue rooms first to see an estimate","learning.estimate_unavailable_message":"Estimate unavailable.","learning.estimate_error.learning_unavailable":"Learning is unavailable, so this run cannot be estimated.","learning.estimate_error.battery_unavailable":"The battery level cannot be read, so this run cannot be estimated.","learning.estimate_error.estimate_unavailable":"No estimate is available for this run yet.","learning.estimate_error.estimate_failed":"The estimate could not be worked out for this run.","learning.estimate_unavailable_title":"Estimate unavailable","learning.estimated_job_time":"Estimated Job Time","learning.phase_context_title":"Currently on step {step} of {total}","learning.phase_context_next":"Next: {step}","learning.finished_at":"Finished at {time}","learning.hours_minutes":"{hours}h {minutes}m","learning.hours_only":"{hours}h","learning.incomplete_title":{one:"Last run {outcome} \u2014 1 room missed",other:"Last run {outcome} \u2014 {count} rooms missed"},"learning.run_incomplete_toast":{one:"Run incomplete \u2014 1 room missed. Open Rooms to retry.",other:"Run incomplete \u2014 {count} rooms missed. Open Rooms to retry."},"learning.job_will_use":"Job will use","learning.learning_active":"Learning active","learning.live_progress":"Live Progress","learning.milliliters":"{ml} ml","learning.minutes_left":"~{minutes} left","learning.minutes_only":"{minutes} min","learning.minutes_short":"{value} min","learning.mop_wash_label":{one:"{total} ({count} cycle \xD7 {per} every {interval})",other:"{total} ({count} cycles \xD7 {per} every {interval})"},"learning.mop_wash_label_none":"0 min (no cycles scheduled)","learning.next_room":"Next room","learning.note_intensity_mismatch":"estimated from different intensity","learning.note_no_data":"No data yet","learning.note_runs_to_reliable":{one:"{count} run to reliable",other:"{count} runs to reliable"},"learning.outcome_cancelled":"cancelled","learning.outcome_failed":"failed","learning.outcome_interrupted":"interrupted","learning.overhead_breakdown":"Overhead breakdown","learning.overhead_dust_empty":"Dust empty","learning.overhead_mop_wash":"Mop wash","learning.overhead_recharge":"Recharge","learning.overhead_return":"Return to dock","learning.overhead_startup":"Startup","learning.overhead_transitions":"Transitions","learning.process_pending_runs":"Process pending runs","learning.processing_pending_fresh":{one:"Not computed yet \xB7 1 run pending",other:"Not computed yet \xB7 {count} runs pending"},"learning.processing_pending_stale":{one:"1 new run pending",other:"{count} new runs pending"},"learning.processing_toggle":"Process runs automatically","learning.queue_missed_rooms":"Queue missed rooms","learning.returning_to_dock":"Returning to dock","learning.robot_stuck":"Robot may be stuck in current room","learning.room_skipped":"Skipped","learning.room_fallback":"Room {id}","learning.stall_detail":"({elapsed} elapsed)","learning.stall_detail_expected":"({elapsed} elapsed, expected {expected})","learning.stat_actual":"Actual","learning.stat_delta":"Delta","learning.stat_predicted":"Predicted","learning.stat_rooms":"Rooms","learning.stats_stale":"Estimates may be outdated","learning.stats_stale_with_time":"Estimates may be outdated (last rebuilt {time})","learning.tank_after_run":"Tank after run","learning.tank_now":"Tank now","learning.unknown":"Unknown","learning.waiting_next_room":"Waiting for next room update","learning.water_estimate":"Water estimate","maintenance.attention_empty":"Everything currently looks healthy.","maintenance.attention_subtitle_none":"No maintenance or replacement items currently need attention","maintenance.attention_subtitle_some":"Items currently flagged for service or replacement attention","maintenance.attention_title":"Needs Attention","maintenance.begin_reset_title_device":"Send the reset command to the device for this replacement item.","maintenance.begin_reset_title_integration":"Reset this tracked maintenance interval and refresh the dashboard snapshot.","maintenance.clock_candidate.saturates_at_zero":"Counts a single part \u2014 stops at 0 until that part is reset","maintenance.category_maintenance":"Maintenance","maintenance.category_replacement":"Replacement","maintenance.confirm_reset":"Confirm Reset","maintenance.dock_fw":"Dock fw {version}","maintenance.due_in_days":{one:"Due in ~{count} day",other:"Due in ~{count} days"},"maintenance.due_in_months":{other:"Due in ~{count} months"},"maintenance.due_in_weeks":{other:"Due in ~{count} weeks"},"maintenance.due_overdue":"Overdue","maintenance.clock_picker_current":"In use","maintenance.clock_picker_empty":"No suitable counter found on this vacuum","maintenance.clock_picker_intro":"Pick the counter that tracks how long this vacuum has run. Parts the vacuum does not track itself are measured against it.","maintenance.clock_picker_loading":"Looking for counters\u2026","maintenance.clock_picker_title":"Maintenance counter","maintenance.clock_set":"Counter: {name}","maintenance.clock_unset":"No maintenance counter selected","maintenance.component_label.main_brush":"Main Brush","maintenance.component_label.side_brush":"Side Brush","maintenance.component_label.filter":"Filter","maintenance.component_label.sensor":"Sensor","maintenance.component_label.dustbin":"Dustbin","maintenance.component_label.mop_cloth":"Mop Cloth","maintenance.component_label.water_filter":"Water Filter","maintenance.component_label.caster_wheel":"Caster Wheel","maintenance.component_label.main_wheel":"Main Wheel","maintenance.component_label.dock_cleaning_brush":"Dock Cleaning Brush","maintenance.component_label.dock_strainer":"Dock Strainer","maintenance.component_label.dock_dust_bag":"Dock Dust Bag","maintenance.component_label.clean_water_tank":"Clean Water Tank","maintenance.component_label.dirty_water_tank":"Dirty Water Tank","maintenance.component_label.rolling_brush":"Rolling Brush","maintenance.component_label.mopping_cloth":"Mopping Cloth","maintenance.component_label.mop":"Mop","maintenance.component_label.mop_pad_holders_dock":"Mop Pad Holders","maintenance.component_label.omnidirectional_wheel":"Omnidirectional Wheel","maintenance.due_today":"Due today","maintenance.due_tomorrow":"Due tomorrow","maintenance.hours":{one:"{value} hour",other:"{value} hours"},"maintenance.hours_remaining":"{hours} remaining","maintenance.interval_default_button":"Default","maintenance.interval_default_hint":"Default {hours}h","maintenance.interval_default_title":"Restore manufacturer default ({hours}h)","maintenance.interval_label":"Interval","maintenance.interval_max_hint":"Max {hours}h","maintenance.interval_unit":"hours","maintenance.items_empty_maintenance":"No maintenance items reported.","maintenance.items_empty_replacements":"No replacement items reported.","maintenance.items_subtitle":"Switch between maintenance intervals and replacement items","maintenance.items_title":"Items","maintenance.left_of":"{remaining} left of {total}","maintenance.ml_remaining":"~{ml} ml remaining","maintenance.modal_fallback_name":"Item details","maintenance.notes_label":"Notes","maintenance.overview_subtitle":"Backend maintenance snapshot","maintenance.overview_title":"Maintenance Overview","maintenance.percent_remaining":"{percent}% remaining","maintenance.priority_normal":"Normal","maintenance.replacement_overview_subtitle":"Replacement inventory and lifecycle snapshot","maintenance.replacement_overview_title":"Replacement Overview","maintenance.reset_confirm_device":"This will send the reset command to the device for {name}.","maintenance.reset_confirm_integration":"This will reset the tracked maintenance interval for {name}.","maintenance.resetting":"Resetting...","maintenance.stat_attention":"Attention","maintenance.stat_cleans":"Cleans","maintenance.stat_healthy":"Healthy","maintenance.stat_items":"Items","maintenance.stat_priority":"Priority","maintenance.stat_status":"Status","maintenance.stat_total_cleaned":"Total cleaned","maintenance.stat_total_time":"Total time","maintenance.stat_water":"Water","maintenance.station_water_detail":"Base station water reservoir status","maintenance.clean_water_tank_title":"Clean Water Tank","maintenance.dirty_water_tank_title":"Dirty Water Tank","maintenance.tank_status_detail":"Tank status reported by the device","maintenance.station_water_title":"Station Water","maintenance.attention_summary":{one:"1 upkeep item needs attention.",other:"{count} upkeep items need attention."},"maintenance.attention_summary_none":"No upkeep items need attention.","maintenance.status_empty":"Empty","maintenance.status_good":"Good","maintenance.status_replace_now":"Replace Now","maintenance.status_replace_soon":"Replace Soon","maintenance.status_tracked":"Tracked","maintenance.status_unknown":"Unknown","maintenance.status_warning":"Warning","maintenance.steps_empty":"No model-aware steps were provided for this item.","maintenance.steps_label":"Steps","maintenance.tab_maintenance_items":"Maintenance Items","maintenance.tab_replacements":"Replacements","maintenance.tab_subtitle_maintenance":"Integration-managed maintenance intervals","maintenance.tab_subtitle_replacements":"Upstream replacement-style items","maintenance.tab_title_maintenance":"Maintenance Items","maintenance.tab_title_replacements":"Replacement Items","maintenance.tabs_aria":"Maintenance item groups","maintenance.unknown_remaining_life":"Unknown remaining life","maintenance.unnamed_item":"Unnamed item","maintenance.updated":"Updated {time}","maintenance.used_of":"{used} used of {total}","maintenance.used_since_reset":"{used} used since reset","maintenance.value_unknown":"Unknown","maintenance.water_empty":"Empty","maintenance.water_high":"High","maintenance.water_low":"Low","maintenance.water_medium":"Medium","map.adjusting":"Adjusting:","map.analyse_map":"Analyse map","map.analysis_failed":"Analysis failed","map.analyzing":"Analysing\u2026","map.analyzing_progress":"Analyzing\u2026 (10-30s)","map.assign_link_to":"Link to {name}","map.assign_taken_segment":"Already linked to another segment","map.assign_taken_shape":"Already linked to another shape","map.assign_unlink":"Unlink","map.assign_unlink_name":"Unlink {name}","map.backdrop_image_hint":"any map picture \u2014 drawn on, never auto-segmented","map.backdrop_image_label":"Backdrop image","map.backdrop_none":"no backdrop yet","map.backdrop_title":"Custom backdrop","map.cancel_delete_title":"Cancel the pending delete","map.compose_add_circle":"\uFF0B Circle","map.compose_add_rect":"\uFF0B Rectangle","map.compose_add_to_start":" \xB7 add a shape to start","map.compose_clear_all":"Clear all","map.compose_cutout_off":"Make cutout","map.compose_cutout_off_title":"Carve this shape out of the room (cutout)","map.compose_cutout_on":"\u26CF Cutout (carving)","map.compose_cutout_on_title":"Carving a hole \u2014 tap to fill instead","map.compose_done":"Done","map.compose_done_title":"Stop editing this shape","map.compose_merge":"\u26D3 Merge","map.compose_merge_cancel":"Cancel \u2014 tap a shape to merge","map.compose_merge_start_title":"Combine another shape into this room","map.compose_merge_stop_title":"Stop merging","map.compose_move_prompt":"Move: the whole room, or just this piece","map.compose_no_rooms":"No rooms discovered for this map yet \u2014 link a shape to a room here once they appear.","map.compose_rooms":"Compose rooms","map.compose_save":"Save rooms","map.compose_scope_piece":"Piece","map.compose_scope_piece_title":"Move just this shape","map.compose_scope_room":"Room","map.compose_scope_room_title":"Move the whole room together","map.compose_selected":"Selected:","map.compose_shape_count":{one:"{count} shape",other:"{count} shapes"},"map.compose_split":"Split out","map.compose_split_title":"Make this shape its own room again","map.compose_step_coarse":"Coarse","map.compose_step_fine":"Fine","map.compose_step_med":"Med","map.compose_tap_to_drop":"\u2026or tap the map to drop the shape there.","map.compose_tap_to_edit":" \xB7 tap one to edit","map.config_back":"Rooms","map.config_back_aria":"Back to rooms","map.config_click_segment":"Click a segment on the map to adjust it.","map.config_no_image":"No map image uploaded yet.","map.config_title":"Map Configuration","map.confirm_delete":"Confirm Delete","map.delete_variant_confirm_title":"Click again to confirm \u2014 or click anywhere else to cancel","map.delete_variant_title":"Delete this image (does not affect the map itself)","map.deleting":"Deleting\u2026","map.dock":"Dock","map.draw_zone":"Draw a zone to clean","map.edge_bottom":"Bottom","map.edge_contract":"Contract {edge}","map.edge_expand":"Expand {edge}","map.edge_left":"Left","map.edge_right":"Right","map.edge_top":"Top","map.edges":"Edges","map.empty_custom_hint":"Open Map Configuration to upload this layout's backdrop, then draw + save its rooms.","map.empty_live_hint":"The live map appears once the robot has one \u2014 start a clean, or open the robot's app to build its map.","map.empty_no_image_title":"No map image available.","map.empty_rendering_hint":"Drawing the map from the device's room data \u2014 one moment.","map.empty_rendering_title":"Rendering the map\u2026","map.empty_upload_hint":"Upload and analyze a map image to enable map view.","map.floor_place_pick_room":"Select a room above.","map.floor_plan_alt":"Floor plan","map.furnished_align":"Align art","map.furnished_align_hint":"Drag the art on the map, or nudge it here. Scale + rotate to match.","map.furnished_art_alt":"Furnished home render","map.furnished_export":"\u2B07 Save map image","map.furnished_export_failed":"Couldn't save the map image","map.furnished_export_title":"Download the current live map image to trace your furniture over","map.furnished_fine_trim":"Fine trim \xB115\xB0","map.furnished_fine_trim_aria":"Fine rotation trim, plus or minus 15 degrees","map.furnished_intro":"Upload a to-scale render of your home, then align it over the live map \u2014 the live robot, dock, and cleaning path ride on top.","map.furnished_mode_art":"Art","map.furnished_mode_art_title":"Show your furnished art (live map hidden)","map.furnished_mode_blend":"Blend","map.furnished_mode_blend_title":"Art over a faded live map \u2014 best for aligning","map.furnished_mode_live":"Live","map.furnished_mode_live_title":"Show the live map only (art hidden)","map.furnished_no_size":"The live map has no image size yet \u2014 start a clean or open the robot's app so it publishes a map frame, then align.","map.furnished_render_mode":"Render mode","map.furnished_replace_art":"Replace art","map.furnished_reset":"Reset placement","map.furnished_reset_title":"Remove the placement (keeps the uploaded image)","map.furnished_save_align":"Save alignment","map.furnished_save_align_title":"Save this alignment","map.furnished_tip":"Tip: save the current map image, draw your furniture over it, then upload that \u2014 it'll line up almost perfectly (the art is already registered to the map pixels). The live robot may show in the saved frame on some maps \u2014 just ignore it when tracing.","map.furnished_title":"Furnished render","map.furnished_upload_art":"Upload art","map.goto_hint":"Tap the map to send the robot there","map.goto_point":"Send the robot to a point","map.hide_area":"Hide area\u2026","map.hide_clear":"Clear ({count})","map.hide_done":"Done","map.hide_draw_hint":"Drag a box over the map to hide it; \xD7 removes one.","map.image_variants":"Image Variants","map.layer_current_room":"Current room","map.layer_dock":"Dock","map.layer_hidden_areas":"Hidden areas","map.layer_no_go":"No-go zones","map.layer_no_mop":"No-mop zones","map.layer_obstacles":"Obstacles","map.layer_path":"Cleaning path","map.layer_robot":"Robot + heading","map.layer_room_area":"Room area (m\xB2)","map.layer_walls":"Virtual walls","map.layer_zones":"Device zones","map.layers_hint":"Overlays appear on the live-map backdrop.","map.layers_title":"Map Layers","map.layout_create":"Create","map.layout_delete":"Delete layout","map.layout_name_placeholder":"Layout name","map.link_to_room":"Link to room","map.mascot_dock_home":"Drag to set the mascot's docked home spot","map.mascot_following":"Following the robot","map.mascot_reposition":"Drag to reposition","map.no_segments":"No segments analysed","map.nudge_down":"Down","map.nudge_left":"Left","map.nudge_right":"Right","map.nudge_up":"Up","map.nudge_vertex_down":"Nudge vertex down","map.nudge_vertex_left":"Nudge vertex left","map.nudge_vertex_right":"Nudge vertex right","map.nudge_vertex_up":"Nudge vertex up","map.obstacle":"obstacle","map.offset_label":"Offset: {x} px, {y} px","map.reanalyse":"Re-analyse","map.remove_hidden_area_aria":"Remove hidden area","map.remove_hidden_area_title":"Remove this hidden area","map.replace":"Replace","map.reset_translation":"Reset translation","map.reset_vertex":"Reset this vertex","map.resize_h_minus":"\uFF0D H","map.resize_h_plus":"\uFF0B H","map.resize_w_minus":"\uFF0D W","map.resize_w_plus":"\uFF0B W","map.rotate":"Rotate map 90\xB0","map.switch_map":"Switch the active map","map.frame_gate_notice":"Map switched \u2014 zone drawing pauses until the robot re-localizes (move it or start a clean). Running saved zones and room cleans still work.","map.frame_gate_override":"Enable drawing anyway","map.frame_gate_override_hint":"Only if you know the robot's position is correct \u2014 a zone drawn before the robot re-localizes can clean the wrong area.","map.rotate_aria":"Rotate map 90 degrees","map.rotate_ccw":"\u21BA Rotate","map.rotate_cw":"\u21BB Rotate","map.rotate_left":"Rotate left","map.rotate_left_01":"Rotate left 0.1\xB0","map.rotate_left_1":"Rotate left 1\xB0","map.rotate_left_90":"Rotate left 90\xB0","map.rotate_right":"Rotate right","map.rotate_right_01":"Rotate right 0.1\xB0","map.rotate_right_1":"Rotate right 1\xB0","map.rotate_right_90":"Rotate right 90\xB0","map.save_failed":"Save failed","map.scale_grow":"Grow","map.scale_minus":"\uFF0D Scale","map.scale_plus":"\uFF0B Scale","map.scale_shrink":"Shrink","map.seg_adjusted":", {count} adjusted","map.seg_count":"{count} segments","map.seg_custom_layout_title":"Custom layout: {name}","map.seg_cv":"Auto (CV)","map.seg_cv_title":"Detect rooms automatically from the map image","map.seg_cv_unavailable":`<strong>Auto (CV)</strong> map segmentation needs optional packages ({packages}) that aren't installed in this Home Assistant. Use <strong>Live map</strong>, a <strong>custom layout</strong>, or manual bounds instead \u2014 see the <a href="https://kingchddg901.github.io/Vacuum_Agent/docs/user-guide/16-making-your-own-maps/" target="_blank" rel="noopener">map setup guide</a>.`,"map.seg_live":"Live map","map.seg_live_title":"Draw rooms over your vacuum's live map","map.seg_new":"\uFF0B New","map.seg_new_title":"Add a custom layout (its own backdrop + rooms)","map.seg_title":"Segmentation","map.segment_fallback":"Segment {id}","map.segment_hint_configurable":"Tap to queue \xB7 Double-tap to configure","map.segment_hint_queue":"Tap to queue","map.stale_badge_title":"The map couldn't be refreshed \u2014 showing the last known view.","map.stale_last_seen":"Last seen {value}","map.toggle_floor_texture":"Toggle VA-rendered floor","map.toggle_va_render":"Toggle VA-rendered map","map.upload":"Upload","map.upload_failed":"Upload failed","map.uploading":"Uploading\u2026","map.variant_dark_hint":"primary \u2014 clearest room colours","map.variant_dark_label":"Dark","map.variant_default_hint":"fallback","map.variant_default_label":"Default","map.variant_light_hint":"assist \u2014 wall detection","map.variant_light_label":"Light","map.variant_not_uploaded":"not uploaded","map.vertices":"Vertices","map.zone_clean":"Zone clean","map.zone_clean_n":"Clean {count} zones","map.zone_clean_one":"Clean zone","map.zone_clear":"Clear","map.zone_empty":"Drag a box on the map to add a zone.","map.zone_remove":"Remove zone {num}","map.zone_setting_intensity":"Intensity","map.zone_setting_mode":"Mode","map.zone_setting_suction":"Suction","map.zone_setting_water":"Water","map.zone_settings":"Settings","map.zone_settings_note":"apply to the whole clean","map.zone_zones":"Zones","map.zoom_controls_aria":"Map zoom controls","map.zoom_fit":"Fit map to screen","map.zoom_fit_aria":"Fit to screen","map.zoom_in":"Zoom in","map.zoom_level_aria":"Current zoom level","map.zoom_out":"Zoom out","metrics.battery_all_jobs":"All jobs (mixed + single)","metrics.battery_area_used":"{area} m\xB2 | {pct} % used","metrics.battery_awaiting_charge_session":"Awaiting next charge session","metrics.battery_awaiting_first_job":"Awaiting first job","metrics.battery_bucket_clean_mode":"Clean mode","metrics.battery_bucket_empty":"{label} \u2014 no single-bucket jobs yet","metrics.battery_bucket_fan_speed":"Fan speed","metrics.battery_bucket_water_level":"Water level","metrics.battery_by_clean_mode":"By clean mode","metrics.battery_by_fan_speed":"By fan speed","metrics.battery_by_water_level":"By water level","metrics.battery_charge_cycles":"Charge cycles","metrics.battery_charge_cycles_detail":"Cumulative drain \xF7 100","metrics.battery_charge_rate":"Charge rate","metrics.battery_charging_now":"Charging now","metrics.battery_col_bucket":"Bucket","metrics.battery_col_jobs":"Jobs","metrics.battery_col_last_rate":"Last rate","metrics.battery_col_mean_per_m2":"Mean","metrics.unit_per_m2":"%/m\xB2","metrics.unit_per_min":"%/min","rooms.override_order.toggle_label":"Override device order","rooms.override_order.consent":"Changes the saved sequence in your Roborock app","rooms.override_order.path_optimizing":"Vacuum optimises the path itself","rooms.override_order.matching":"Sequence matches your queue","rooms.override_order.mismatch":"Sequence differs from your queue \u2014 Apply to update","rooms.override_order.unverifiable":"Could not read the device's saved sequence","rooms.override_order.apply":"Apply queue to device","rooms.override_order.clear":"Clear device sequence","rooms.override_order.device_label":"Device:","rooms.override_order.queue_label":"Queue:","rooms.override_order.empty_placeholder":"(empty)","metrics.battery_samples_tooltip":"Jobs used to compute this mean (a job missing the required inputs is counted but not sampled).","metrics.unit_per_hour":"%/h","metrics.unit_percent":"%","metrics.unit_square_meters":"m\xB2","metrics.unit_hours":"h","metrics.unit_ml":"ml","metrics.battery_col_notes":"Notes","metrics.battery_col_zone":"Zone","metrics.battery_drain_subtitle":"Only jobs where every room used the same setting feed these means. Mixed-mode runs still update the all-jobs row but skip per-bucket buckets.","metrics.battery_drain_title":"Drain per m\xB2 by single-bucket job","metrics.battery_health":"Health %","metrics.battery_health_building":"Building baseline","metrics.battery_health_vs_first":"vs first {count} full charges","metrics.battery_last_job_per_m2":"Last job %/m\xB2","metrics.battery_last_job_title":"Most recent completed job","metrics.battery_last_sample":"Last sample","metrics.battery_mixed":"(mixed)","metrics.battery_no_completed_job":"No completed job yet \u2014 sensors populate after the first finalized run.","metrics.battery_post_job_recharge":"Post-job recharge","metrics.battery_rates_title":"Charge rates by zone","metrics.battery_raw_files_subtitle":"Long-term review is best done from the raw files written by the integration. Chart any of the sensors above with HA's history-graph or apexcharts-card; for deeper analysis open the CSV in a spreadsheet.","metrics.battery_raw_files_title":"Raw data files","metrics.battery_row_area":"Area","metrics.battery_row_avg_rate":"Avg rate","metrics.battery_row_battery_used":"Battery used","metrics.battery_row_drain_per_hour":"Drain per hour","metrics.battery_row_drain_per_m2":"Drain per m\xB2","metrics.battery_row_drain_rate":"Drain rate","metrics.battery_row_duration":"Duration","metrics.battery_row_ended":"Ended","metrics.battery_row_job_id":"Job ID","metrics.battery_row_recharge_delta":"Recharge delta","metrics.battery_row_recharge_duration":"Recharge duration","metrics.battery_row_recorded":"Recorded","metrics.battery_row_single_clean_mode":"Single clean mode","metrics.battery_row_single_fan_speed":"Single fan speed","metrics.battery_row_single_water_level":"Single water level","metrics.battery_row_weighted_by":"Weighted by","metrics.battery_zone_high":"High (\u2265 80 %)","metrics.battery_zone_high_note":"CV taper \u2014 earliest health drop indicator","metrics.battery_zone_last_session":"Last full session","metrics.battery_zone_last_session_note":"Charged {pct} %","metrics.battery_zone_low":"Low (\u2264 29 %)","metrics.battery_zone_low_note":"Slow precharge / soft-cell signal","metrics.battery_zone_mid_job":"Mid-job (15\u219275)","metrics.battery_zone_mid_job_note":"Rolling mean | {count} samples","metrics.battery_zone_overall":"Overall","metrics.battery_zone_overall_note":"Any active charge interval","metrics.chip_search_aria":"Search {label}","metrics.chip_search_placeholder":"Search\u2026","metrics.detail_jobs_used":"{jobs} jobs | {used} used","metrics.detail_robot_overhead":"Robot {robot} | Overhead {overhead}","metrics.detail_runs_used":"{runs} runs | {used} used","metrics.detail_trust_runs_to_trusted":"Trust {trust} | {runs} runs to trusted","metrics.detail_water_recharge":"Water {water} | Recharge {recharge}","metrics.detail_water_trust":"Water {water} | Trust {trust}","metrics.dock_accuracy_updated":"Accuracy Updated","metrics.dock_accuracy_updated_detail":"Latest accuracy update","metrics.dock_avg_overhead_per_job":"Avg Overhead / Job","metrics.dock_avg_overhead_per_job_detail":"Average water overhead per job","metrics.dock_dry_starts":"Dry Starts","metrics.dock_dry_starts_detail":"Dock dry-start count","metrics.dock_dust_empty":"Dust Empty","metrics.dock_dust_empty_detail":"Dock dust-empty count","metrics.dock_last_dry_duration":"Last Dry Duration","metrics.dock_last_dry_duration_detail":"Latest dock dry duration","metrics.dock_last_dry_start":"Last Dry Start","metrics.dock_last_dry_start_detail":"Latest dock dry start","metrics.dock_last_dust_empty":"Last Dust Empty","metrics.dock_last_dust_empty_detail":"Latest dock dust empty","metrics.dock_last_mop_wash":"Last Mop Wash","metrics.dock_last_mop_wash_detail":"Latest dock mop wash","metrics.dock_mop_wash":"Mop Wash","metrics.dock_mop_wash_detail":"Dock mop wash count","metrics.dock_room_stats_rebuilt":"Room Stats Rebuilt","metrics.dock_room_stats_rebuilt_detail":"Latest room stat rebuild","metrics.dock_wash_cycles":"Wash Cycles","metrics.dock_wash_cycles_detail":"Wash cycles inferred from jobs","metrics.dock_water_overhead":"Water Overhead","metrics.dock_water_overhead_detail":"Total dock water overhead","metrics.empty_found_profiles":"No found profiles were returned for the current filters.","metrics.empty_room_profiles":"No room-profile metrics matched the current filters.","metrics.empty_rooms":"No room metrics matched the current filters.","metrics.filter_all_learning_use":"All Learning Use","metrics.filter_all_profiles":"All Profiles","metrics.filter_all_rooms":"All Rooms","metrics.filter_all_statuses":"All Statuses","metrics.filter_learning_use":"Learning Use","metrics.filter_profile":"Profile","metrics.filter_room":"Room","metrics.filter_status":"Status","metrics.filters_subtitle":"Focus the metrics by room, profile, status, or learning use.","metrics.filters_title":"Filters","metrics.found_profiles_subtitle":"Detected profile families and trust state.","metrics.found_profiles_title":"Found Profiles","metrics.loading":"Loading metrics...","metrics.mini_accuracy_rows":"Accuracy Rows","metrics.mini_accuracy_rows_detail":"Accuracy stat rows","metrics.mini_baselines":"Baselines","metrics.mini_baselines_detail":"Room baseline groups","metrics.mini_exact_stats":"Exact Stats","metrics.mini_exact_stats_detail":"Exact room-learning stat groups","metrics.mini_found_profiles":"Found Profiles","metrics.mini_found_profiles_detail":"Profiles with learning history attached","metrics.mini_recharge_count":"Recharge Count","metrics.mini_recharge_count_detail":"Observed mid-job recharges","metrics.mini_wash_cycles":"Wash Cycles","metrics.mini_wash_cycles_detail":"Wash cycles recorded from jobs","metrics.panel_subtitle":"Usage, learning quality, water, and dock metrics across the learning dataset.","metrics.panel_title":"Metrics","metrics.profile_fallback":"Profile","metrics.room_fallback":"Room","metrics.save_candidate":"Save Candidate","metrics.save_candidate_title":"Suggested save candidate","metrics.save_profile":"Save Profile","metrics.save_profile_title":"Save this learned profile","metrics.saving":"Saving...","metrics.stat_excluded":"Excluded","metrics.stat_jobs":"Jobs","metrics.stat_updated":"Updated","metrics.stat_used":"Used","metrics.tabs_aria":"Metrics groups","metrics.unavailable":"Metrics unavailable.","metrics.unknown":"Unknown","metrics.water_overhead":"Water Overhead","metrics.water_overhead_detail":"Dock or wash overhead water","metrics.water_profiles_subtitle":"Average total water use per profile.","metrics.water_profiles_title":"Highest Water Profiles","metrics.water_robot":"Robot Water","metrics.water_robot_detail":"Robot-applied cleaning water","metrics.water_rooms_subtitle":"Average total water use per room.","metrics.water_rooms_title":"Highest Water Rooms","metrics.water_total":"Total Water","metrics.water_total_detail":"Total water used across matching jobs","metrics.window_last_30_days":"Last 30 Days","metrics.window_last_7_days":"Last 7 Days","metrics.window_today":"Today","mobile.dock_status_label":"Dock Status:","mobile.more":"More","mobile.more_sheet_aria":"Additional views","mobile.nav_primary_aria":"Primary","mobile.tab_dock":"Dock","mobile.tab_learning_review":"Learning Review","mobile.tab_map_config":"Map Config","mobile.tab_room_rules":"Room Rules","mobile.tab_rooms":"Rooms","mobile.tab_setup":"Setup","mobile.tab_stats":"Stats","mobile.tab_theme":"Theme","mobile.tab_upkeep":"Upkeep","mobile.vacuum_status_label":"Vacuum Status:","nav.battery":"Battery","nav.dock_status":"Dock Status:","nav.tab_base_station":"Base Station","nav.tab_learning_review":"Learning Review","nav.tab_maintenance":"Maintenance","nav.tab_metrics":"Metrics","nav.tab_room_rules":"Room Rules","nav.tab_rooms":"Rooms","nav.tab_setup":"Setup","nav.tab_theme":"Theme","nav.unavailable_base_station":"Base station view unavailable","nav.unavailable_learning_review":"Learning review view unavailable","nav.unavailable_maintenance":"Maintenance view unavailable","nav.unavailable_map_config":"Map config unavailable","nav.unavailable_metrics":"Metrics view unavailable","nav.unavailable_room_rules":"Room rules view unavailable","nav.unavailable_rooms":"Rooms view unavailable","nav.unavailable_setup":"Setup unavailable","nav.unavailable_theme":"Theme view unavailable","nav.unavailable_unknown":"Unknown view","nav.vacuum_status":"Vacuum Status:","relative.days_ago":{other:"{count}d ago"},"relative.hours_ago":{other:"{count}h ago"},"relative.just_now":"just now","relative.minutes_ago":{other:"{count}m ago"},"relative.months_ago":{other:"{count}mo ago"},"relative.weeks_ago":{other:"{count}w ago"},"relative.years_ago":{other:"{count}y ago"},"relative.yesterday":"yesterday","review.badge_attribution_disagreement":"Room Mismatch","review.badge_attribution_disagreement_title":"The live room signal disagreed with the assigned room order for part of this run. The assignment was kept \u2014 open the run to check which room was cleaned.","review.badge_excluded":"Excluded","review.badge_external":"External","review.badge_multi_room":"Multi Room","review.badge_recharge":"Recharge","review.badge_errors":"Errors","review.badge_errors_count":{one:"1 error",other:"{count} errors"},"review.badge_errors_seconds":"{seconds}s spent in an error state during this run","review.badge_errors_from_dock":"{seconds}s from the dock","review.badge_errors_from_robot":"{seconds}s from the robot","review.badge_errors_unattributed":"{seconds}s not attributed to specific hardware","review.badge_sanity_failed":"Sanity Failed","review.badge_single_room":"Single Room","review.badge_suggested_exclude":"Suggested Exclude","review.custom_reason_placeholder":"Enter a reason\u2026","review.detail_area_m2":"{value} m\xB2","review.detail_battery":"Battery {value}","review.detail_minutes":"{value} min","review.detail_outlier":"Outlier {value}","review.detail_water":"Water {value} ml","review.exclude":"Exclude","review.exclude_reason":"Exclude Reason","review.filter_all_learning_use":"All Learning Use","review.filter_all_origins":"All Origins","review.filter_all_profiles":"All Profiles","review.filter_all_rooms":"All Rooms","review.filter_all_statuses":"All Statuses","review.filter_learning_use":"Learning Use","review.filter_origin":"Origin","review.filter_profile":"Profile","review.filter_room":"Room","review.filter_sort":"Sort","review.filter_status":"Status","review.filters_subtitle":"Narrow to room, profile, status, or learning use.","review.filters_title":"Filters","review.kv_area":"Area Cleaned","review.kv_primary_room":"Primary Room","review.kv_profile":"Profile","review.kv_rooms":"Rooms","review.kv_zones":"Zones","review.kv_scope":"Scope","review.kv_used_for_learning":"Used For Learning","review.loading":"Loading learning history...","review.matched_profiles_title":"Matched Profiles","review.matcher_chip_title":"Filter learning jobs to this profile","review.matcher_clean_mode":"Cleaning Mode","review.matcher_clean_passes":"Cleaning Passes","review.matcher_clean_path":"Cleaning Path","review.matcher_count":{one:"{count} exact match found.",other:"{count} exact matches found."},"review.matcher_edge_mopping":"Edge Mopping","review.matcher_empty":"Adjust the matcher fields until they line up with a saved profile exactly.","review.matcher_no_matches":"No exact profile matches for the current settings.","review.matcher_reset":"Reset Matcher","review.matcher_subtitle":"Try room-editor settings locally to find exact learned profile matches without editing a live room.","review.matcher_suction_level":"Suction Level","review.matcher_title":"Profile Matcher","review.matcher_water_level":"Water Level","review.panel_subtitle":"Review runs used for learning and exclude bad history when needed.","review.panel_title":"Learning Review","review.passes":{one:"{count} Pass",other:"{count} Passes"},"review.profile_fallback":"Profile","review.restore":"Restore","review.room_fallback":"Room","review.runs_empty":"No learning history jobs matched the current filters.","review.runs_subtitle":"Newest first unless another sort is selected.","review.runs_truncated":"Showing {shown} of {total} matching runs \u2014 narrow the filters to see the rest.","review.runs_title":"Runs","review.search_aria":"Search {label}","review.search_placeholder":"Search\u2026","review.sort_newest":"Newest","review.stat_jobs":"Jobs","review.stat_profiles":"Profiles","review.stat_rooms":"Rooms","review.stat_updated":"Updated","review.unavailable":"Learning history unavailable.","review.unknown":"Unknown","review.working":"Working...","room_access.accessed_from_help":"The room that grants access to this room. Read-only \u2014 set from the other room's editor.","room_access.accessed_from_here_help":"Select the rooms this room unlocks. A room already claimed by another room cannot be selected here.","room_access.accessed_from_here_label":"Rooms Accessed From Here","room_access.accessed_from_label":"Accessed From","room_access.claimed_by":"Already claimed by Room {room}","room_access.dock_room_help":"The dock room is the origin of the access tree. It has no inbound dependencies. Only one room can be the dock room. Releasing it clears the whole access graph for this map.","room_access.dock_room_label":"Dock Room","room_access.graph_issues_label":"Graph Issues","room_access.invalid_graph":"Invalid room access graph.","room_access.dock_held_by":"{room} is the dock room. Release it there first.","room_access.issue.card.no_dock_room":"Set a dock room before linking rooms. The dock room is the origin of the access tree.","room_access.missing_room":"Missing Room {id}","room_access.edge_into_dock":"This link points at the dock room. It can be removed, but not re-added.","room_access.issue.list_separator":", ","room_access.issue.self_reference":"{room} cannot grant access to itself.","room_access.issue.missing_room":"{room} still references missing room {missing_room}.","room_access.issue.duplicate_edge":"{room} has the same access target listed more than once for {target}.","room_access.issue.cycle_detected":"Access links create a loop: {rooms}.","room_access.issue.multiple_inbound":"{room} is granted access by more than one room ({sources}). Each room can only have one inbound link.","room_access.issue.missing_dock_room":"One room must be marked as the dock room before access links can be considered healthy.","room_access.issue.multiple_dock_rooms":"Only one dock room is allowed. Current dock rooms: {rooms}.","room_access.issue.missing_dependency":"{room} needs an inbound dependency so it can be reached from {dock}.","room_access.issue.unreachable_from_dock":"{room} is not reachable from {dock} through the current access links.","room_access.issue.unknown_issue":"The access graph contains an unknown issue.","room_access.issue.duplicate_edges":"{room} lists the same access target more than once.","room_access.issue.missing_room_references":"{room} references a room that no longer exists.","room_access.issue.cycle":"These access links would create a loop.","room_access.issue.card.room_not_found":"That room is no longer on the active map. Reopen the room list and try again.","room_access.issue.card.invalid_access_graph":"Those access links would leave the room graph invalid, so nothing was saved.","room_access.issue.card.missing_room":"This room no longer exists on the active map.","room_access.issue.card.self_reference":"A room cannot grant access to itself.","room_access.issue.card.duplicate_edges":"Each access link can only appear once.","room_access.issue.card.missing_room_references":"All access links must point to rooms on the current map.","room_access.issue.card.multiple_inbound":"{target} already has an inbound link from {claimant}. Each room can only be reached from one room.","room_access.issue.card.cycle":"This access setup would create a loop in the room graph.","room_access.is_dock_room":"This is the Dock Room","room_access.no_inbound":"No room grants access here yet.","room_access.no_other_rooms":"No other rooms are available on this map.","room_access.save":"Save Access","room_access.set_dock_room":"Set as Dock Room","room_access.title":"{name} Access","room_card.carpet_notice":"Carpet room \u2014 mop fields hidden","room_card.cleaning_mode_label":"Cleaning Mode","room_card.cleaning_path_label":"Cleaning Path","room_card.edge_mopping_label":"Edge Mopping","room_card.editor_name_hint":"Overrides the label shown on the card.","room_card.editor_name_override_label":"Name override","room_card.editor_name_placeholder":"Leave blank to use room name","room_card.editor_no_room_switches":"No room switches found for {vacuum}.","room_card.editor_open_theme_panel":"Open the theme editor","room_card.editor_open_theme_panel_hint":"The panel's Theme tab, where this card's colours, spacing and shadows are set. Opening it leaves this dialog.","room_card.editor_optional":"(optional)","room_card.editor_pick_room":"\u2014 pick a room \u2014","room_card.editor_pick_vacuum":"\u2014 pick a vacuum \u2014","room_card.editor_room_label":"Room","room_card.editor_select_vacuum_first":"Select a vacuum first.","room_card.editor_va_theme_hint":"Replaces the Home Assistant theme with the one set for this vacuum. Off by default, so adding this option never changes a dashboard you already built.","room_card.editor_va_theme_label":"Use the Vacuum Agent theme","room_card.editor_vacuum_label":"Vacuum","room_card.passes_1":"1 Pass","room_card.passes_2":"2 Passes","room_card.passes_label":"Passes","room_card.room_fallback":"Room {room_id}","room_card.select_hint":"Click the room name to select it for cleaning \u2014 this clears all other rooms in the queue.","room_card.start":"Start","room_card.starting":"Starting\u2026","room_card.suction_level_label":"Suction Level","room_card.unsaved_badge":"Unsaved","room_card.water_level_label":"Water Level","vacuum_card.dock":"Dock","vacuum_card.editor_sections_hint":"Hide a section to keep the card compact; sections also hide when the vacuum doesn't support them.","vacuum_card.editor_sections_label":"Sections","vacuum_card.editor_show_companion":"Show companion animal","vacuum_card.editor_show_dock":"Show dock button","vacuum_card.editor_show_map":"Show map (draw zones)","vacuum_card.editor_show_profiles":"Show saved profiles","vacuum_card.editor_show_scenes":"Show app scenes","vacuum_card.editor_title_label":"Card title","vacuum_card.editor_title_placeholder":"Leave blank to use the vacuum name","vacuum_card.include_room":"Include this room in the run","vacuum_card.map_label":"Map","vacuum_card.map_loading":"Loading map\u2026","vacuum_card.zone_remove":"Tap to remove this zone","vacuum_card.zones_at_cap":"max zones","vacuum_card.zones_clean":{one:"Clean {count} zone",other:"Clean {count} zones"},"vacuum_card.zones_clear":"Clear","vacuum_card.zones_drawn":{one:"{count} zone drawn",other:"{count} zones drawn"},"vacuum_card.zones_failed":"Couldn't start the zone clean \u2014 try again.","vacuum_card.zones_hint":"Drag on the map to draw a zone to clean","vacuum_card.no_rooms":"No rooms found for this vacuum \u2014 import a map and configure rooms first.","vacuum_card.passes_n":{one:"{count} Pass",other:"{count} Passes"},"vacuum_card.profiles_label":"Your profiles","vacuum_card.profiles_placeholder":"\u2014 run a saved profile \u2014","vacuum_card.rooms_label":"Rooms","vacuum_card.rooms_selected":{one:"{count} selected",other:"{count} selected"},"vacuum_card.scenes_hint":"Selecting a scene arms it; it runs when you press Start.","vacuum_card.scenes_label":"App scenes","vacuum_card.scenes_placeholder":"\u2014 run an app scene \u2014","vacuum_card.start":"Start","vacuum_card.start_failed":"Couldn't start the run \u2014 check the vacuum and try again.","vacuum_card.starting":"Starting\u2026","vacuum_card.status.cleaning":"Cleaning","vacuum_card.status.docked":"Docked","vacuum_card.status.error":"Error","vacuum_card.status.idle":"Idle","vacuum_card.status.paused":"Paused","vacuum_card.status.returning":"Returning to dock","vacuum_card.status.unavailable":"Unavailable","vacuum_card.status.unknown":"Unknown","room_editor.access":"Access","room_editor.carpet_notice":"Carpet room \u2014 locked to vacuum-only modes","room_editor.cleaning_mode":"Cleaning Mode","room_editor.cleaning_passes":"Cleaning Passes","room_editor.cleaning_path":"Cleaning Path","room_editor.cleaning_profile":"Cleaning Profile","room_editor.color_default":"Default (palette)","room_editor.color_label":"Room Color","room_editor.color_pick_title":"Pick a custom color for this room","room_editor.color_reset":"Reset","room_editor.custom":"Custom","room_editor.edge_mopping":"Edge Mopping","room_editor.excluded":"Excluded","room_editor.included":"Included","room_editor.meta_custom":"Current room settings are custom and not linked to a saved profile.","room_editor.meta_profile_builtin":"{label} is built in and read-only.","room_editor.meta_profile_custom":"{label} is a custom reusable profile.","room_editor.meta_select":"Select a profile to apply reusable room settings.","room_editor.mopstate_mopping":"Mopping \u2014 water tank attached","room_editor.mopstate_vacuum":"Vacuum only \u2014 no water tank","room_editor.pass":{one:"{count} Pass",other:"{count} Passes"},"room_editor.passes_global_note":"Passes apply to the whole run \u2014 the highest value set on any room in the run is used for all of them.","room_editor.queue_status_label":"Current queue status:","room_editor.save_as_new":"Save as New","room_editor.save_over":"Save Over","room_editor.suction_level":"Suction Level","room_editor.transition_callout":"Shape analysis suggests this may be a hallway or connecting corridor.","room_editor.transition_is":"Transition Space","room_editor.transition_mark":"Mark as Transition","room_editor.transition_space_label":"Transition Space","room_editor.water_level":"Water Level","room_estimate.empty_notes":"No extra estimate notes for this room right now.","room_estimate.label_battery":"Battery","room_estimate.label_done_by":"Done by","room_estimate.label_elapsed":"Elapsed","room_estimate.label_estimated_time":"Estimated time","room_estimate.label_mode":"Mode","room_estimate.label_progress":"Progress","room_estimate.label_projected_water":"Projected water","room_estimate.label_remaining":"Remaining","room_estimate.label_samples":"Samples","room_estimate.label_source":"Source","room_estimate.label_water_level":"Water level","room_estimate.modal_title":"{name} Estimate","room_estimate.note_allocated_estimate":{one:"Shared across {count} room cleaned together",other:"Shared across {count} rooms cleaned together"},"room_estimate.note_intensity_mismatch":"Estimated from different intensity","room_estimate.note_no_learned_data":"No learned data yet","room_estimate.note_runs_to_reliable":{one:"{count} run to reliable",other:"{count} runs to reliable"},"room_estimate.section_live":"Live Progress","room_estimate.section_notes":"Learning Notes","room_estimate.section_summary":"Estimate Summary","room_estimate.section_water":"Water Projection","room_estimate.subtitle_done_by":"done by {time}","room_estimate.water_ml":"~{ml} ml","room_rules.add_rule":"Add Rule","room_rules.also_affects":{one:"\u2192 also affects {count} room",other:"\u2192 also affects {count} rooms"},"room_rules.change_clean_intensity":"Clean Intensity","room_rules.change_clean_mode":"Clean Mode","room_rules.change_clean_passes":"Clean Passes","room_rules.change_edge_mopping":"Edge Mopping","room_rules.change_fan_speed":"Fan Speed","room_rules.change_water_level":"Water Level","room_rules.condition":"Condition","room_rules.disabled":"Disabled","room_rules.editor_title_edit":"Edit Rule - {name}","room_rules.editor_title_new":"New Rule - {name}","room_rules.empty":"No rooms yet \u2014 set up rooms first under Setup \u2192 Import Active Map (the highlighted button) \u2192 Configure Rooms, then add rules here.","room_rules.enabled":"Enabled","room_rules.entity_help_choose":"Choose a Home Assistant entity to drive this rule.","room_rules.entity_help_current":"Current: {state}","room_rules.entity_help_options":{one:"{count} option",other:"{count} options"},"room_rules.entity_help_type":"Type: {category}","room_rules.operator_group.state":"State","room_rules.operator_group.existence":"Existence","room_rules.operator_group.equality":"Equality","room_rules.operator_group.numeric":"Numeric","room_rules.operator_group.list":"List","room_rules.operator.is_on":"Is ON","room_rules.operator.is_off":"Is OFF","room_rules.operator.exists":"Exists","room_rules.operator.missing":"Missing","room_rules.operator.equals":"Equals","room_rules.operator.not_equals":"Not equals","room_rules.operator.gt":">","room_rules.operator.gte":"\u2265","room_rules.operator.lt":"<","room_rules.operator.lte":"\u2264","room_rules.operator.in":"In list","room_rules.operator.not_in":"Not in list","room_rules.entity_category.boolean":"On/off","room_rules.entity_category.enum":"Choice","room_rules.entity_category.numeric":"Number","room_rules.entity_category.text":"Text","room_rules.entity_category.unknown":"Unknown","room_rules.entity_help_unavailable":"This entity is not currently available in Home Assistant.","room_rules.entity_help_unit":"Unit: {unit}","room_rules.entity_id":"Entity ID","room_rules.entity_search_empty":"No matching Home Assistant entities found.","room_rules.fan_out_help":"When this rule fires, also apply its settings to the rooms below. Each room's own rules still win for any fields they set; this fills in fields the room hasn't already overridden.","room_rules.fan_out_label":"Also apply to","room_rules.help_blocker":"Skip this room entirely when the condition is true.","room_rules.help_max":"Max: {max}","room_rules.help_min":"Min: {min}","room_rules.help_modifier":"Override this room's cleaning settings when the condition is true.","room_rules.kind_blocker":"Blocker","room_rules.kind_modifier":"Modifier","room_rules.label_field":"Label","room_rules.label_placeholder":"e.g. Skip when door is open","room_rules.no_rules_for_room":"No rules configured for {name}.","room_rules.op_is_on":"is ON","room_rules.op_is_off":"is OFF","room_rules.op_exists":"exists","room_rules.op_missing":"is missing","room_rules.effect_exclude":"Exclude room","room_rules.effect_exclude_reason":"Exclude - {reason}","room_rules.effect_modify":"Modify settings","room_rules.optional":"(optional)","room_rules.reason":"Reason","room_rules.reason_placeholder_blocker":"e.g. Door open","room_rules.reason_placeholder_modifier":"e.g. Reduce water near door","room_rules.rule_type":"Rule Type","room_rules.save_rule":"Save Rule","room_rules.select_a_value":"Select a value","room_rules.select_room_above":"Select a room above.","room_rules.setting_overrides":"Setting Overrides","room_rules.setting_overrides_help":`Select overrides to apply. "-" means keep the room's saved setting.`,"room_rules.unnamed_rule":"Unnamed rule","room_rules.value":"Value","room_rules.value_list_help":"Comma-separated list of values.","room_rules.value_multi_help":"Choose one or more allowed values from the entity itself.","room_rules.value_placeholder_list":"value1, value2, ...","room_rules.value_placeholder_text":"e.g. home, 25, true","rooms.access_not_set":"Access not set","rooms.add_charge_break":"+ Charge break","rooms.add_wait_break":"+ Wait break","rooms.another_room":"another room","rooms.battery_label":"Battery: {value}","rooms.block_reason.no_rooms_included":"No rooms included.","rooms.block_reason.already_cleaning":"Already cleaning.","rooms.block_reason.returning_to_dock":"Returning to dock.","rooms.block_reason.vacuum_error":"Vacuum has an error.","rooms.block_reason.start_blocked":"Start is blocked.","rooms.block_reason.incomplete_access_graph":"Room access is incomplete for {rooms}. Complete their access links, or open the dock room's Access panel and release it \u2014 that clears the graph and lets basic runs work again.","rooms.block_reason.access_graph_required_for_rules":"Room rules require a complete access graph. Configure the dock room and room connections before using rules.","rooms.block_reason.access_graph_required":"Room blockers require a manual room access graph before they can be used.","rooms.block_reason.rooms_blocked":"Some rooms are blocked by their rules and will be skipped.","rooms.block_reason.confirmation_required":"Confirmation is required before starting this reduced run.","rooms.block_reason.job_paused":"A tracked job is paused. Resume or cancel it before starting a new one.","rooms.block_reason.onboarding_required":"Finish setting up this map before starting a clean.","rooms.block_reason.no_target_map":"Select a target map first.","rooms.block_reason.map_mismatch":"The selected map is not the one the vacuum is currently using.","rooms.block_reason.no_rooms_selected":"Select at least one room first.","rooms.block_reason.invalid_payload":"There is nothing to clean in this run.","rooms.block_reason.mid_job_service":"The dock is servicing the current job. Cleaning continues when it finishes.","rooms.block_reason.active_job_running":"A room clean is already running.","rooms.block_reason.vacuum_busy":"The vacuum is busy and cannot start a room clean yet.","rooms.block_reason.dock_drying":"The dock is drying its mop pads. A clean can still start.","rooms.block_reason.all_selected_rooms_blocked":"Every selected room is currently blocked.","rooms.block_reason.not_enough_clean_water":"There is not enough clean water to finish the selected rooms.","rooms.block_reason.low_clean_water_margin":"This run will leave very little clean water.","rooms.block_reason.blocked":"Start is blocked.","rooms.block_reason.rule_blocked":"Blocked by a room rule.","rooms.block_reason.access_blocked":"Blocked - the route to this room passes through a blocked room.","rooms.blocked_fallback":"Blocked","rooms.blocked_rooms":"Blocked Rooms","rooms.cancel_run":"Cancel Run","rooms.cancel_warning":'Tap "Confirm Cancel" again to send the vacuum back to the dock, or press <strong>Cancel</strong> to keep the job running.',"rooms.charge_time_varies":"Charge time varies with the battery level when it docks.","rooms.chip_charge_label":"Charge to","rooms.chip_charge_to":"Charge to {target}%","rooms.chip_wait":"Wait {minutes} min","rooms.chip_wait_label":"Wait","rooms.clear_breaks":"Clear breaks","rooms.clear_queue":"Clear Queue","rooms.move_step":"Move step","rooms.remove_break":"Remove break","rooms.add_zone":"+ Zone","rooms.zone_fallback":"Zone","rooms.zone_time_learned":"Learned from {count} run(s)","rooms.zone_time_estimated":"Estimated from zone size (no runs yet)","rooms.zone_picker_title":"Add a zone step","rooms.zone_picker_empty":"No saved zones on this map yet.","rooms.zone_picker_add":"Add to queue","rooms.companion_animal":"Companion animal","rooms.configure":"Configure","rooms.configure_map":"Configure map","rooms.confirm_cancel":"Confirm Cancel","rooms.confirm_clear":"Confirm Clear","rooms.confirm_start":"Confirm Start","rooms.count_rooms":{one:"1 room",other:"{count} rooms"},"rooms.count_zones":{one:"1 zone",other:"{count} zones"},"rooms.live_queue_label":"Live queue","rooms.derived_via":"(via {room}'s {rule})","rooms.drag_to_reorder":"Drag to reorder","rooms.duration_skipped":"~{duration} skipped","rooms.edge_mop_on":"Edge Mop On","rooms.elapsed_label":"Elapsed: {value}","rooms.empty":"No rooms yet \u2014 open the Setup tab and run Import Active Map (the highlighted button), then Configure Rooms to get started.","rooms.estimate_label":"Estimate: {value}","rooms.exclude_room_aria":"Exclude room {name}","rooms.force_exact_order":"Force this exact order","rooms.hide_companion":"Hide companion","rooms.hide_map_textures":"Hide room patterns","rooms.hide_room_card_textures":"Hide room-card textures","rooms.hide_room_labels":"Hide room labels","rooms.icon_size":"Icon size","rooms.include_room_aria":"Include room {name}","rooms.included":"included","rooms.intensity_mismatch":"intensity mismatch","rooms.last_cleaned_label":"Last cleaned: {value}","rooms.list_view":"List view","rooms.locate":"Locate","rooms.map_view":"Map view","rooms.mascot_bar_hide":"Hide companion controls","rooms.mascot_bar_show":"Show companion controls","rooms.mascot_follow_off":"Make the mascot ride the live robot position (replaces the dot)","rooms.mascot_follow_on":"Mascot follows the live robot position \u2014 tap for room/dock mode","rooms.mascot_follows_robot":"Mascot follows robot","rooms.mascot_physics":"Mascot physics","rooms.moonwalk_off":"Normal universe \u2014 the mascot faces the way it's heading. Tap for Moonwalk mode.","rooms.moonwalk_on":"\u{1F57A} Moonwalk mode \u2014 the mascot glides backward. Tap for Normal universe.","rooms.mode_label":"Mode: {value}","rooms.mode_mop":"Mop","rooms.mode_vacuum":"Vacuum","rooms.mode_vacuum_mop":"Vacuum + Mop","rooms.modified_rooms":"Modified Rooms","rooms.move":"Move","rooms.move_room":"Move room","rooms.n_blocked":{other:"{count} blocked"},"rooms.n_included":{other:"{count} included"},"rooms.n_passes":"{count}\xD7 passes","rooms.no_rooms_queued":"No rooms queued \u2014 toggle rooms to include them","rooms.note_intensity_mismatch_title":"Estimate was learned from a different cleaning intensity or profile.","rooms.note_no_learned_data_title":"This room is using a fallback estimate until enough learned samples are collected.","rooms.note_runs_to_reliable_title":"Estimated {count} more runs to reach high confidence.","rooms.open_room_settings_aria":"Open room settings for {name}","rooms.pause":"Pause","rooms.percent_complete":"{pct}% complete","rooms.profile_custom":"Custom","rooms.profile_deep":"Deep","rooms.profile_quick":"Quick","rooms.profile_standard":"Standard","rooms.profile_user_1":"User Profile 1","rooms.profile_vacuum_only_deep":"Vacuum Only Deep","rooms.profile_vacuum_only_quick":"Vacuum Only Quick","room_profile.passes":{one:"{count} Pass",other:"{count} Passes"},"rooms.progress_label":"Progress: {pct}%","rooms.projected_water_use":"Projected water use: ~{ml} ml","rooms.queue_chip_title":"Click for settings \xB7 Double-click for estimate \xB7 Hold to remove from queue","rooms.queue_room_aria":"Queue room {name}","rooms.rainbow_bridge":"Rainbow Bridge","rooms.reduced_run_detected":"Reduced Run Detected","rooms.remaining_label":"Remaining: {value}","rooms.remaining_left":"~{value} left","rooms.resume":"Resume","rooms.room_fallback":"Room","rooms.room_settings":"Room settings","rooms.run_plan_title":"This Job","rooms.running":"Running","rooms.select_all":"Select All","rooms.settings_adjusted":"Settings adjusted","rooms.show_companion":"Show companion","rooms.show_map_textures":"Show room patterns","rooms.show_room_card_textures":"Show room-card textures","rooms.stall_capture_enable":"Turn on stall capture","rooms.stall_capture_disable":"Turn off stall capture","rooms.show_room_labels":"Show room labels","rooms.source_label":"Source: {value}","rooms.start_cleaning":"Start Cleaning","rooms.strict_order_on_label":"Strict order: ON","rooms.strict_order_on_text":"Strict order ON \u2014 rooms will clean one at a time in the order shown (slower: a dock trip between rooms).","rooms.global_settings_title":"This run\u2019s settings","rooms.global_settings_note":"Your robot\u2019s per-room settings are switched off, so these apply to every room in this run.","rooms.global_settings_carpet_note":"{rooms} will be vacuumed rather than mopped. This mode sets one water level for the whole run, so carpet cannot be kept dry inside a mopping stage.","rooms.global_settings_phase_note":"Each stage can differ \u2014 anything left alone follows the settings above.","rooms.global_settings_phase":"Stage {n} \u2014 {label}","rooms.order_advisory":"Cleaning order here is advisory: this vacuum cleans rooms in the order saved in its own app \u2014 set a cleaning Sequence there to enforce it \u2014 or optimises the path itself.","rooms.trouble_note_title":"This room was missed in {pct}% of recent runs. Consider checking for obstacles or map accuracy.","rooms.trust_learning":"Learning","rooms.trust_reliable":"Reliable","rooms.trust_tooltip_with_samples":"{label} \xB7 {count} samples","rooms.trust_uncertain":"Uncertain","rooms.trust_unlearned":"Unlearned","rooms.warnings":"Warnings","rooms.water_label":"Water: {value}","rooms.water_ml":"~{ml} ml water","run_profiles.create_profile":"Create Profile","run_profiles.add_charge_step":"Add a charge step","run_profiles.add_wait_step":"Add a wait","run_profiles.capture_group":"Add current rooms as a group","run_profiles.capture_vac_then_mop":"Add vacuum, then mop","run_profiles.editor_title_edit":"Edit Saved Profile","run_profiles.editor_title_new":"Create Run Profile","run_profiles.empty":"No saved profiles yet.","run_profiles.expose_as_button":"Expose as Home Assistant Button","run_profiles.exposed_as_button":"\xB7 Exposed as button","run_profiles.name_label":"Name","run_profiles.name_placeholder":"Morning Clean","run_profiles.room_count":{one:"{count} room",other:"{count} rooms"},"run_profiles.room_fallback":"Room {id}","run_profiles.run":"Run","run_profiles.runs_as":"Runs in this order","run_profiles.save_over":"Save Over Profile","run_profiles.save_this_setup":"Save This Setup","run_profiles.step_charge_to":"Charge to","run_profiles.step_clean":"Clean","run_profiles.step_group_empty":"(no rooms)","run_profiles.step_move_down":"Move down","run_profiles.step_move_up":"Move up","run_profiles.step_remove":"Remove step","run_profiles.step_unsupported_position":"Will be skipped (unsupported position)","run_profiles.step_wait":"Wait","run_profiles.step_zone":"Zone","run_profiles.minutes_unit":"min","run_profiles.steps_capture_hint":"Set up the rooms you want next in the Rooms view, then add them as a group.","run_profiles.vac_then_mop_hint":"Vacuum, then mop adds both passes over the enabled rooms. A carpet room is vacuumed twice.","run_profiles.steps_hint":"Vacuum, dock to recharge, then keep cleaning \u2014 all in one run.","run_profiles.steps_label":"Run steps","run_profiles.subtitle":"Save this room setup and reapply it later without rebuilding the queue by hand.","run_profiles.title":"Run Profiles","profile_card.configure":"Select a vacuum, map, and profile in the card editor.","profile_card.loading":"Loading\u2026","profile_card.not_found":"Profile not found for this vacuum and map.","profile_card.untitled":"Untitled profile","profile_card.editor_map_label":"Map","profile_card.editor_pick_map":"\u2014 pick a map \u2014","profile_card.editor_profile_label":"Profile","profile_card.editor_pick_profile":"\u2014 pick a profile \u2014","profile_card.editor_no_maps":"No maps found for this vacuum.","profile_card.editor_no_profiles":"No saved profiles for this map.","saved_zones.area_m2":"{area} m\xB2","saved_zones.cancel_draw":"Cancel","saved_zones.clean_selected":{one:"Clean {count} selected",other:"Clean {count} selected"},"saved_zones.clean_selected_empty":"Clean selected","saved_zones.clear":"Clear","saved_zones.draw":"+ Draw a zone","saved_zones.draw_hint":"Drag a box on the map, then Save.","saved_zones.empty":"No saved zones yet.","saved_zones.over_cap":"Max {max} zones per clean","saved_zones.rename":"Rename","saved_zones.room_select_aria":"File under room","saved_zones.save_drawn":"Save zone","saved_zones.select_zone":"Select {name}","saved_zones.selected_badge":{one:"{count} selected",other:"{count} selected"},"saved_zones.subtitle":"Named spots you can re-clean any time \u2014 filed under the room they're in.","saved_zones.title":"Saved Zones","saved_zones.unassigned":"Unassigned","setup.add":"Add","setup.add_another_vacuum":"Add another vacuum","setup.add_vacuum":"Add Vacuum","setup.step_add_vacuum":"Add vacuum","setup.step_import_active_map":"Import active map","setup.step_save_rooms":"Configure rooms","setup.step_calibrate_map":"Calibrate map","setup.step_set_dock_position":"Set dock position","setup.floor_rotation_deg":"{deg}\xB0","setup.floor_fit":"Placement","setup.floor_fit_zoom_in":"Show less of the material","setup.floor_fit_zoom_out":"Show more of the material","setup.floor_fit_readout":"x {x} \xB7 y {y} \xB7 {scale}\xD7","setup.floor_fit_reset":"Centre","setup.floor_material_none":"Default","setup.floor_hardwood":"Hardwood","setup.floor_laminate":"Laminate","setup.floor_tile":"Tile","setup.floor_marble":"Marble","setup.floor_granite":"Granite","setup.floor_concrete":"Concrete","setup.floor_carpet_low_pile":"Low-Pile Carpet","setup.floor_carpet_high_pile":"High-Pile Carpet","setup.all_vacuums_managed":"All detected vacuums are already managed.","setup.auto_adapter_default":"Auto (adapter default)","setup.check_status":"Check Status","setup.click_to_exclude":"Click to exclude","setup.click_to_include":"Click to include","setup.complete_add_vacuum_first":"Complete Add Vacuum first.","setup.complete_map_import_first":"Complete map import first.","setup.configure_each_map":"Configure each imported map \u2014 exclude ghost rooms and set floor types.","setup.configure_rooms":"Configure Rooms","setup.configured_badge":"\u2713 Configured","setup.delete_map":"Delete Map","setup.delete_type_confirm":"Type <strong>{name}</strong> to confirm deletion.","setup.delete_warning":"Delete <strong>{name}</strong>? This removes all rooms, history, and learning data for this map from the integration. The upstream cloud map is not affected.","setup.deleting":"Deleting\u2026","setup.description":"Steps below are declared by your vacuum adapter. Each must complete in order. New rooms discovered after setup will surface here for review before they enter the room library.","setup.drift_new_hint":"The vacuum reports rooms you haven't configured yet \u2014 after splitting a room in the vacuum's own app, for example. Add a real one to keep its settings and give it a cleaning profile, or reject it as a phantom if it isn't a real room.","setup.adopt_room":"Add room","setup.adopt_needs_active_map":"Switch the vacuum to this map to add it","setup.drift_new_title":"New rooms discovered ({count})","setup.drift_removed_hint":"These rooms have been missing from discovery long enough to be confirmed removed. Reconfigure the matching map to drop them.","setup.drift_removed_title":"Rooms no longer reported ({count})","setup.drift_transient_hint":'Missing from recent discovery passes but not yet confirmed removed \u2014 likely a transient API glitch. Use "Force remove" only if you know the room is permanently gone.',"setup.drift_transient_title":"Temporarily missing ({count})","setup.force_remove_now":"Force remove now","setup.import_active_map":"Import Active Map","setup.import_active_map_prompt":"Import the vacuum's currently active map. Make sure it has completed a mapping run first.","setup.import_another_map":"Import Another Map","setup.live_map_camera_hint":`Use a live map image/camera entity as this vacuum's map backdrop \u2014 for example the <code>camera.&lt;device&gt;_map</code> entity from the eufy-clean fork. Choose "Auto" to use the adapter default.`,"setup.live_map_camera_title":"Live map camera","setup.loading_rooms":"Loading rooms\u2026","setup.map_label":"map {id}","setup.map_n":"Map {id}","setup.maps_imported":"{count} maps imported.","setup.no_rooms_discovered":"No rooms discovered yet. Run a clean cycle so the vacuum reports its room list, then refresh setup status.","setup.no_rooms_for_map":"No rooms found for this map.","setup.no_rooms_selected_hint":"Select at least one room to save. To remove this map entirely, use Delete Map instead.","setup.no_step_handler":'No handler for step "{id}".',"setup.protection_reason.only_map":"This is the only imported map for this vacuum.","setup.protection_reason.has_active_job":"A cleaning job is running or was recently active on this map.","setup.protection_reason.has_learning_data":{one:"This map has cleaning history for {count} room.",other:"This map has cleaning history for {count} rooms."},"setup.protection_reason.has_rules":"One or more rooms have automation rules configured.","setup.protection_reason.has_access_graph":"One or more rooms are part of an access graph.","setup.panel_name_hint":"Rename this vacuum's entry in the Home Assistant sidebar. After saving, refresh the page to see the new name. Leave blank to reset to the default.","setup.panel_name_title":"Panel name","setup.ready_banner":"\u2713 Setup complete \u2014 switch to the Rooms tab to start cleaning.","setup.reconcile_dismiss_button":"Dismiss","setup.reconcile_dismissing":"Dismissing\u2026","setup.reconcile_dropped_sentence":{one:"<strong>{names}</strong> was removed from this map and its settings were discarded.",other:"<strong>{names}</strong> were removed from this map and their settings were discarded."},"setup.reconcile_formerly":"Formerly {name}","setup.reconcile_rediscover_button":"Re-discover rooms","setup.reconcile_refresh_failed":"The map changed, but the refresh didn't go through automatically.","setup.reconcile_renamed_hint":"Same room number, different name \u2014 either you renamed it in the app, or re-mapping reused this number for a different space. It can't be told apart automatically; review before updating.","setup.reconcile_renamed_title":"Renamed rooms ({count})","setup.reconcile_renumbered_hint":"The vacuum reassigned these room numbers after re-mapping. Saved settings will follow automatically \u2014 no action needed.","setup.reconcile_renumbered_title":"Rooms renumbered ({count})","setup.reconcile_stale_note":"The map changed while you were reviewing \u2014 this is the current state.","setup.reconcile_update_button":"Update saved rooms","setup.reconcile_updated_count":{one:"Updated {count} room.",other:"Updated {count} rooms."},"setup.reconcile_updating":"Updating\u2026","setup.reconfigure":"Reconfigure","setup.refresh":"Refresh","setup.register_vacuum_prompt":"Register this vacuum with the integration so it can be managed.","setup.reject_as_phantom":"Reject as phantom","setup.room_editor_hint":"Deselect rooms you don't want managed (phantom rooms, closets, etc.). Set each real room's floor type \u2014 it drives the cleaning profile system.","setup.room_n":"Room {id}","setup.rooms_configured_drift":"Rooms configured. Drift detection watches for new or removed rooms below.","setup.save_room_config":"Save Room Configuration","setup.title":"Vacuum Setup","setup.unmanaged_vacuums_hint":"These vacuums are available in Home Assistant but not yet managed. Adding one registers its adapter and a sidebar panel (the integration reloads).","setup.vacuum_registered":"Vacuum registered.","setup.working":"Working\u2026","shell.setup_add_title":"Add your vacuum","shell.setup_eufy_note":'Using a Eufy vacuum? The <a href="https://github.com/jeppesens/eufy-clean" target="_blank" rel="noopener">eufy-clean</a> integration provides that entity.',"shell.setup_lede":"The integration is installed but no vacuum is configured yet, so the panel can't show your rooms, jobs, or controls until you point it at your vacuum.","shell.setup_no_entity_body":"This integration works on top of whatever Home Assistant integration provides your vacuum \u2014 make sure your vacuum is set up and producing a working <code>vacuum.*</code> entity first, then come back here and choose it.","shell.setup_no_entity_title":"If you don't see a vacuum entity in the dropdown","shell.setup_reload_note":"The integration will reload and this page will turn into the full Vacuum Agent panel with your rooms, learning history, and controls.","shell.setup_step_configure":"Click <strong>Configure</strong>","shell.setup_step_find":"Find <strong>Vacuum Agent</strong>","shell.setup_step_open":"Open <strong>Settings \u2192 Devices &amp; Services</strong>","shell.setup_step_pick":"Pick your <code>vacuum.*</code> entity from the dropdown and submit","shell.setup_title":"Vacuum Agent \u2014 setup needed","shell.view_error":"View error \u2014 check console ({view})","theme.alpha_aria_label":"{label} opacity","theme.apply_preset":"Apply Preset","theme.apply_preset_title":"Apply this built-in marble preset to the active theme","theme.browse_gallery":"Browse gallery","theme.clear_filters":"Clear","theme.color_hint":"Drag for opacity \xB7 Double tap for color","theme.colormix_hint":"Drag ratio \xB7 Edit color references","theme.discard":"Discard","theme.download":"Download","theme.download_floor":"Download Floor","theme.download_floor_title":"Download just this floor type as a shareable preset .json","theme.download_title":"Download theme as a .json file","theme.export":"Export","theme.export_title":"Copy theme JSON to clipboard","theme.filter_all":"All","theme.filter_modified":"Customised","theme.filters":"Filters","theme.filters_count":"Filters ({count})","theme.floor_scope_title":"Floor type to export as a shareable preset","theme.gallery_link_title":"Browse the theme gallery (opens in a new tab)","theme.group_no_match":'No tokens in {title} match "{query}".',"theme.group_search_placeholder":"Search {title}...","theme.import":"Import","theme.import_title":"Paste theme JSON from clipboard","theme.json_modal_copy":"Copy","theme.json_modal_hint_export":"Copy this JSON to share or back up the active theme. It's not saved anywhere \u2014 it's gone when you close this.","theme.json_modal_hint_import":"Paste a theme export below, then Import. (Or use Upload for a file.)","theme.json_modal_import":"Import","theme.json_modal_notify_title":"Post this export to a Home Assistant persistent notification to grab later (useful for batch exports when clipboard/download are blocked)","theme.json_modal_paste_placeholder":"Paste theme JSON here\u2026","theme.json_modal_send_to_ha":"Send to HA","theme.json_modal_title_export":"Export theme","theme.json_modal_title_import":"Import theme","theme.marble_preset_title":"Built-in marble preset to apply to the active theme","theme.mode_active_theme":"Active theme","theme.mode_clear_device":"Clear device override","theme.mode_follow_system":"Follow system","theme.mode_label":"Theme mode","theme.mode_mode":"Mode","theme.mode_note":"Theme edits are shared. Only the <em>selected</em> theme is local to this browser.","theme.mode_this_device":"This device only","theme.mode_this_device_only":"this device only","theme.mode_use_everywhere":"Use everywhere","theme.modified_only":"Unsaved only","theme.no_tokens_match_filters":"No tokens match the current theme filters.","theme.preset_active":"Active","theme.presets_empty":"No themes available.","theme.presets_no_match":"No themes match these filters.","theme.save_as_new":"Save as New","theme.save_changes":"Save Changes","theme.search_themes_placeholder":"Search themes...","theme.search_toggle":"Search and filter","theme.search_tokens_placeholder":"Search tokens...","theme.shadow_add_layer":"Add layer","theme.shadow_blur":"Blur","theme.shadow_color":"Colour","theme.shadow_inset":"Inset","theme.shadow_layer_label":"Layer {n}","theme.shadow_move_down":"Move layer down","theme.shadow_move_up":"Move layer up","theme.shadow_offset_x":"X","theme.shadow_offset_y":"Y","theme.shadow_remove_layer":"Remove layer","theme.shadow_spread":"Spread","theme.tab_palette":"Palette","theme.tab_themes":"Themes","theme.tab_tokens":"Tokens","theme.tag_add_placeholder":"add a tag\u2026","theme.tag_done_title":"Done editing tags","theme.tag_edit_title":"Edit tags","theme.tag_remove_title":"Remove tag","theme.token_default_placeholder":"Default","theme.token_draft":"Draft","theme.token_placeholder_lengths":"e.g. 12px 16px \u2014 blank inherits","theme.token_placeholder_shadow":"e.g. 0 2px 6px rgba(0,0,0,0.3)","theme.tokens_scope_hint":"Vacuum Agent's own tokens. Home Assistant theme variables are a separate system \u2014 a change in your HA theme does not appear here. These tokens can also be set in YAML; values set there do not appear here either.","theme.upload":"Upload","theme.upload_title":"Upload a theme .json file","theme_preview.animal.battery_charging_hint":"pulses","theme_preview.animal.battery_charging_label":"Charging","theme_preview.animal.battery_good_hint":"battery > 50%","theme_preview.animal.battery_good_label":"Good","theme_preview.animal.battery_low_hint":"\u2264 15%","theme_preview.animal.battery_low_label":"Low","theme_preview.animal.battery_mid_hint":"25\u201350%","theme_preview.animal.battery_mid_label":"Mid","theme_preview.animal.battery_warn_hint":"15\u201325%","theme_preview.animal.battery_warn_label":"Warn","theme_preview.animal.parent_note":"Tokens in this <em>parent</em> group apply across <strong>every</strong> animal. The five eye-color tokens (<code>--evcc-animal-eye-*</code>) drive the rows; the global palette tokens (<code>--evcc-animal-fur</code>, <code>--evcc-animal-pupil</code>, etc.) drive every body. Use the per-animal sub-groups below to override for a single animal.","theme_preview.animal.subgroup_note":"Tokens in this sub-group (prefixed <code>--evcc-animal-{animal}-\u2026</code>) override the global Animal Companion tokens for just the {animal}. Leave any token unset to inherit the parent value (or the {animal}'s own built-in default if no theme value is set).","theme_preview.borders.border_strength":"Border Strength","theme_preview.borders.card_shadow":"Card shadow","theme_preview.borders.default":"Default border","theme_preview.borders.hover_shadow":"Hover shadow","theme_preview.borders.shadow_depth":"Shadow Depth","theme_preview.borders.strong":"Strong border","theme_preview.borders.subtle":"Subtle border","theme_preview.chips.active":"Active","theme_preview.chips.default":"Default","theme_preview.chips.excluded":"Excluded","theme_preview.chips.hover":"Hover","theme_preview.chips.included":"Included","theme_preview.chips.matrix":"Chip Matrix","theme_preview.chips.success":"Success","theme_preview.chips.warning":"Warning","theme_preview.confidence.building":"Building confidence","theme_preview.confidence.high":"High confidence","theme_preview.confidence.low":"Low confidence","theme_preview.confidence.medium":"Medium confidence","theme_preview.eyebrow":"Contextual Preview","theme_preview.foundations.chip":"Chip","theme_preview.foundations.composite_desc":"Foundations touch multiple systems, so the preview intentionally mixes a few representative surfaces.","theme_preview.foundations.composite_sample":"Composite Sample","theme_preview.foundations.foundation_input":"Foundation input","theme_preview.foundations.mixed_desc":"Shared gap, radius, font, hover lift, and transition values show up here together.","theme_preview.foundations.mixed_surface":"Mixed Surface","theme_preview.foundations.surface_stack":"Surface Stack","theme_preview.group.animal.desc":"A single representative animal across all five battery-state bands. Eye-color and global palette tokens in this group apply across every animal.","theme_preview.group.animal.title":"Animal Companion Preview","theme_preview.group.animal_sub.desc":"The {animal} across all five battery-state bands. Tokens in this sub-group (prefixed --evcc-animal-{animal}-) override the global Animal Companion palette and eye-state colors for just the {animal}.","theme_preview.group.animal_sub.title":"{animal} Preview","theme_preview.group.borders.desc":"Border strength and elevation samples reveal separation, depth, and hover lift.","theme_preview.group.borders.title":"Borders & Shadows Preview","theme_preview.group.chips.desc":"A compact chip matrix highlights default, active, hover, success, warning, and excluded states.","theme_preview.group.chips.title":"Chip Preview","theme_preview.group.floor.desc":"Live swatches show each material's overlay on the card surface. Opacity, scale, and tint tokens update in real time.","theme_preview.group.floor.title":"Floor Texture Preview","theme_preview.group.floor_user.desc":"A dropped-in material installed in config/eufy_vacuum/materials/. Its layer colour and opacity tokens tint each mask independently, exactly as a shipped material's do.","theme_preview.group.floor_user.title":"{material} Preview","theme_preview.group.floor_carpet_high.desc":"Base color tints the high-pile carpet texture layer on the card surface.","theme_preview.group.floor_carpet_high.title":"Carpet High Pile Preview","theme_preview.group.floor_carpet_low.desc":"Base color tints the low-pile carpet texture layer on the card surface.","theme_preview.group.floor_carpet_low.title":"Carpet Low Pile Preview","theme_preview.group.floor_concrete.desc":"Base color tints the concrete texture layer on the card surface.","theme_preview.group.floor_concrete.title":"Concrete Floor Preview","theme_preview.group.floor_granite.desc":"Base color tints the granite texture layer on the card surface.","theme_preview.group.floor_granite.title":"Granite Floor Preview","theme_preview.group.floor_marble.desc":"Base color tints the marble texture layer on the card surface.","theme_preview.group.floor_marble.title":"Marble Floor Preview","theme_preview.group.floor_tile.desc":"Base and accent colors control the grout lines and tile face on card and map surfaces.","theme_preview.group.floor_tile.title":"Tile Floor Preview","theme_preview.group.floor_wood.desc":"Base and accent colors control the wood grain, seam lines, and directional depth layers.","theme_preview.group.floor_wood.title":"Wood Floor Preview","theme_preview.group.foundations.desc":"A mixed control-surface preview shows spacing, radius, motion, and typography primitives together.","theme_preview.group.foundations.title":"Shared Foundations Preview","theme_preview.group.learning.desc":"Estimate badges and learning panels preview predictive and analytical surfaces.","theme_preview.group.learning.title":"Learning & Metrics Preview","theme_preview.group.modal.desc":"A modal shell sample isolates overlay surfaces, chips, warning states, and backdrop treatment.","theme_preview.group.modal.title":"Modal & Overlay Preview","theme_preview.group.queue.desc":"Queue strip, order chips, and drag feedback samples show sequencing and reorder states.","theme_preview.group.queue.title":"Queue & Ordering Preview","theme_preview.group.dashboard_cards.desc":"A real room card from your own dashboard, so the frame you are editing is the frame you will get.","theme_preview.group.dashboard_cards.title":"Your Card","theme_preview.group.rooms.desc":"Mini room cards expose profile chips, room chips, and room-surface treatment together.","theme_preview.group.rooms.title":"Room Card Preview","theme_preview.group.shell.desc":"Accent, heading, and body text examples show the shell voice this group controls.","theme_preview.group.shell.title":"Shell & Typography Preview","theme_preview.group.status.desc":"Status dots, confidence badges, and alert surfaces show semantic state color relationships.","theme_preview.group.status.title":"Status & Alerts Preview","theme_preview.group.surfaces.desc":"Shared card, panel, and input surfaces show the base material language for the editor.","theme_preview.group.surfaces.title":"Cards & Surfaces Preview","theme_preview.learning.estimate_badges":"Estimate Badges","theme_preview.learning.estimate_default":"~{min} min default","theme_preview.learning.estimate_learned":"~{min} min learned","theme_preview.learning.panel":"Learning Panel","theme_preview.learning.reanchor_note":"Re-anchor suggested after a long interrupted run.","theme_preview.learning.tank_after":"Tank after run: {ml} ml ({pct}%)","theme_preview.learning.water_use":"Estimated water use: {ml} ml","theme_preview.modal.accent_chip":"Accent chip","theme_preview.modal.cannot_undo":"This action cannot be undone.","theme_preview.modal.confirm":"Confirm","theme_preview.modal.subtitle":"Overlay shell preview","theme_preview.modal.title":"Maintenance Reset","theme_preview.modal.type_note":"Type a note...","theme_preview.queue.cat_room":"Cat Room","theme_preview.queue.dragging":"Dragging","theme_preview.queue.drop_target":"Drop target","theme_preview.queue.entry":"Entry","theme_preview.queue.office":"Office","theme_preview.queue.strip":"Queue Strip","theme_preview.rooms.area_rug":"Area Rug","theme_preview.rooms.custom_profile":"Custom Profile","theme_preview.rooms.daily_vacuum":"Daily Vacuum","theme_preview.rooms.hallway":"Hallway","theme_preview.rooms.hardwood":"Hardwood","theme_preview.rooms.kitchen":"Kitchen","theme_preview.rooms.profile_label":"Profile","theme_preview.rooms.room_label":"Room","theme_preview.shell.accent":"Accent","theme_preview.shell.copy":"Primary and secondary text plus accent styling define the card\u2019s voice before any specific feature surface appears.","theme_preview.shell.heading":"Premium vacuum control, calmly organized.","theme_preview.shell.kicker":"EVCC Shell","theme_preview.shell.open_metrics":"Open Metrics","theme_preview.shell.text_muted":"Muted text handles metadata, helper copy, and low-priority hints.","theme_preview.shell.text_primary":"Primary text anchors the main reading path.","theme_preview.shell.text_secondary":"Secondary text supports controls and summaries without overpowering them.","theme_preview.shell.text_stack":"Text Stack","theme_preview.status.cleaning":"Cleaning","theme_preview.status.confidence_alerts":"Confidence & Alerts","theme_preview.status.docked":"Docked","theme_preview.status.dots":"Status Dots","theme_preview.status.error":"Error","theme_preview.status.error_surface":"Error surface","theme_preview.status.idle":"Idle","theme_preview.status.info_surface":"Information surface","theme_preview.status.warning_surface":"Warning surface","theme_preview.surfaces.card_desc":"Shared card background, gap, padding, and surface treatment.","theme_preview.surfaces.card_surface":"Card Surface","theme_preview.surfaces.panel_desc":"Panel surfaces and nested inputs preview layered elevation.","theme_preview.surfaces.panel_input":"Panel + Input","theme_preview.surfaces.raised_card":"Raised Card","theme_preview.surfaces.search_tokens":"Search tokens...","toast.dismiss":"Dismiss","vocab.metrics_tab.learning":"Learning","vocab.metrics_tab.rooms":"Rooms","vocab.metrics_tab.profiles":"Profiles","vocab.metrics_tab.water":"Water","vocab.metrics_tab.dock":"Dock","vocab.metrics_tab.battery":"Battery","vocab.battery_bucket_key.vacuum":"Vacuum","vocab.battery_bucket_key.mop":"Mop","vocab.battery_bucket_key.vacuum_mop":"Vacuum and mop","vocab.battery_bucket_key.vacuum_and_mop":"Vacuum and mop","vocab.battery_bucket_key.quiet":"Quiet","vocab.battery_bucket_key.gentle":"Gentle","vocab.battery_bucket_key.balanced":"Balanced","vocab.battery_bucket_key.standard":"Standard","vocab.battery_bucket_key.boost":"Boost","vocab.battery_bucket_key.turbo":"Turbo","vocab.battery_bucket_key.max":"Max","vocab.battery_bucket_key.off":"Off","vocab.battery_bucket_key.low":"Low","vocab.battery_bucket_key.medium":"Medium","vocab.battery_bucket_key.high":"High","vocab.battery_weighted_by.estimated_minutes":"Est. minutes","vocab.battery_weighted_by.actual_minutes":"Actual minutes","vocab.battery_weighted_by.room_count":"Room count","vocab.battery_weighted_by.none":"None","vocab.health_unavailable_reason.insufficient_discharge_data":"No completed charge has started at 50% or lower and reached 90% or higher, so there's no baseline to compare against yet. A vacuum that docks frequently and rarely runs low may never produce one on its own.","vocab.status.completed":"Completed","vocab.status.canceled":"Canceled","vocab.status.cancelled":"Cancelled","vocab.status.failed":"Failed","vocab.status.interrupted":"Interrupted","vocab.status.idle":"Idle","vocab.status.started":"Started","vocab.status.paused":"Paused","vocab.status.external":"External","vocab.job_scope.single_room":"Single Room","vocab.job_scope.multi_room":"Multi Room","vocab.job_scope.unknown":"Unknown","vocab.origin.external":"External","vocab.origin.internal":"Dispatched","vocab.device_status.cleaning":"Cleaning","vocab.device_status.docked":"Docked","vocab.device_status.idle":"Idle","vocab.device_status.paused":"Paused","vocab.device_status.returning":"Returning","vocab.device_status.error":"Error","vocab.device_status.charging":"Charging","vocab.device_status.standby":"Standby","vocab.device_status.washing":"Washing","vocab.device_status.washing_mop":"Washing Mop","vocab.device_status.drying":"Drying","vocab.device_status.drying_mop":"Drying Mop","vocab.device_status.emptying":"Emptying","vocab.device_status.emptying_dust":"Emptying Dust","vocab.device_status.fault":"Fault","vocab.device_status.offline":"Offline","vocab.device_status.unavailable":"Unavailable","vocab.device_status.unknown":"Unknown","vocab.lifecycle_state.ready":"Ready","vocab.lifecycle_state.map_mismatch":"Map Mismatch","vocab.lifecycle_state.mid_job_service":"Mid-Job Service","vocab.lifecycle_state.dock_drying":"Dock Drying","vocab.lifecycle_state.active_job_running":"Job Running","vocab.lifecycle_state.vacuum_busy":"Vacuum Busy","vocab.used_for_learning.true":"Used For Learning","vocab.used_for_learning.false":"Excluded From Learning","vocab.trust_level.none":"None","vocab.trust_level.building":"Building","vocab.trust_level.low":"Low","vocab.trust_level.medium":"Medium","vocab.trust_level.good":"Good","vocab.trust_level.high":"High","vocab.trust_level.trusted":"Trusted","vocab.maintenance_component.filter":"Filter","vocab.maintenance_component.sensor":"Sensor","vocab.maintenance_component.side_brush":"Side Brush","vocab.maintenance_component.rolling_brush":"Rolling Brush","vocab.maintenance_component.mopping_cloth":"Mopping Cloth","vocab.maintenance_component.cleaning_tray":"Cleaning Tray","vocab.maintenance_component.swivel_wheel":"Swivel Wheel","vocab.estimate_source.learned":"Learned","vocab.estimate_source.default":"Default","vocab.charge_ended_reason.full":"Charged to full","vocab.charge_ended_reason.stopped":"Stopped early","vocab.floor_type.tile":"Tile","vocab.floor_type.wood":"Wood","vocab.floor_type.marble":"Marble","vocab.floor_type.concrete":"Concrete","vocab.floor_type.carpet_low":"Carpet Low","vocab.floor_type.carpet_high":"Carpet High","vocab.floor_type.granite_light":"Granite","vocab.animal.cat":"Cat","vocab.animal.dog":"Dog","vocab.animal.fox":"Fox","vocab.animal.parrot":"Parrot","vocab.animal.raccoon":"Raccoon","vocab.animal.snake":"Snake","vocab.maintenance_kind.maintenance":"Maintenance","vocab.maintenance_kind.replacement":"Replacement","vocab.tank_status.installed":"Installed","vocab.tank_status.not_installed":"Not installed","vocab.tank_status.low_water":"Low water","vocab.tank_status.not_available":"Not available","vocab.estimate_reason.excluded_from_learning":"This run is currently excluded from learning.","vocab.estimate_reason.cancel_like":"This run looks like a canceled run.","vocab.estimate_reason.cancelled":"This run ended as a cancelled job.","vocab.estimate_reason.failed":"This run ended as a failed job.","vocab.estimate_reason.interrupted":"This run ended as an interrupted job.","vocab.estimate_reason.completed":"This run completed normally.","vocab.estimate_reason.test":"This run is marked as a test job.","vocab.estimate_reason.no_learning_runs":"There are not enough learned runs yet.","vocab.estimate_reason.building_samples":"The system is still building enough history to trust this estimate.","vocab.estimate_reason.accuracy_observed":"Trust is supported by real estimate-versus-actual history.","vocab.estimate_reason.not_enough_accuracy_data":"More estimate-versus-actual history is needed before trust can improve.","vocab.estimate_reason.missing_timestamps":"The run did not have enough timestamp data to classify reliably.","vocab.estimate_reason.not_single_room":"Cancel-likely detection currently only applies to single-room jobs.","vocab.estimate_reason.no_transition_history":"No state-transition history was available for this run.","vocab.estimate_reason.service_state_explains_return":"The return looked like a normal service cycle rather than a cancel.","vocab.estimate_reason.no_cancel_like_transition":"No cancel-like transition pattern was observed.","vocab.dock_reason.ready":"Ready.","vocab.dock_reason.unsupported_feature":"This vacuum does not support that dock action.","vocab.dock_reason.missing_action_entity":"The upstream dock control entity was not found.","vocab.dock_reason.job_active":"Finish, pause, or cancel the tracked job before using dock actions.","vocab.dock_reason.not_docked":"The vacuum must be docked before using that dock action.","vocab.dock_reason.already_washing":"The dock is already washing the mop.","vocab.dock_reason.already_drying":"The dock is already drying the mop.","vocab.dock_reason.not_drying":"Stop dry is only useful while the dock is actively drying.","vocab.dock_reason.already_emptying":"The dock is already emptying dust.","vocab.dock_reason.dock_busy":"The dock is currently busy with another service action.","vocab.resegment_reason.capped_to_detectable":"Capped to the rooms detectable from this run.","vocab.sort.newest":"Newest","vocab.sort.outlier":"Highest Outlier","vocab.sort.suggested":"Suggested Exclude","vocab.sort.excluded":"Excluded Only","vocab.exclude_reason.short_test_cancel":"Short Test Cancel","vocab.exclude_reason.manual_test_run":"Manual Test Run","vocab.exclude_reason.false_completion":"False Completion","vocab.exclude_reason.bad_room_attribution":"Bad Room Attribution","vocab.exclude_reason.interrupted_run":"Interrupted Run","vocab.exclude_reason.custom":"Custom\u2026","vocab.exclude_suggested_reason.cancelled":"Cancelled run","vocab.exclude_suggested_reason.failed":"Failed run","vocab.exclude_suggested_reason.interrupted":"Interrupted run","vocab.exclude_suggested_reason.failed_sanity":"Failed sanity check","vocab.exclude_suggested_reason.floor_time_too_short":"Floor time too short","vocab.exclude_suggested_reason.early_return_likely_cancelled":"Returned early","vocab.exclude_suggested_reason.cancel_like":"Looks cancelled","vocab.exclude_suggested_reason.short_duration_vs_profile":"Short vs profile","vocab.exclude_suggested_reason.short_duration_vs_room":"Short vs room","vocab.reason_code.completed":"This run completed normally.","vocab.reason_code.cancelled":"This run ended as a cancelled job.","vocab.reason_code.failed":"This run ended as a failed job.","vocab.reason_code.interrupted":"This run ended as an interrupted job.","vocab.reason_code.test":"This run is marked as a test job.","vocab.reason_code.job_cancelled":"The job was cancelled before it finished.","vocab.reason_code.job_failed":"The job failed before it finished.","vocab.reason_code.job_interrupted":"The job was interrupted before it finished.","vocab.reason_code.test_job":"This run is marked as a test job.","vocab.reason_code.manually_excluded":"This run was manually excluded from learning.","vocab.reason_code.excluded_from_learning":"This run is currently excluded from learning.","vocab.reason_code.invalid_room_count":"This run did not record a valid number of rooms.","vocab.reason_code.invalid_duration":"This run did not record a valid duration.","vocab.reason_code.missing_resolved_rooms":"No rooms could be matched for this run.","vocab.reason_code.failed_sanity":"This run failed the backend sanity checks.","vocab.reason_code.short_duration_vs_profile":"Much shorter than this profile usually takes.","vocab.reason_code.short_duration_vs_room":"Much shorter than this room usually takes.","vocab.reason_code.cancel_like":"This run looks like a canceled run.","vocab.reason_code.cancel_likely":"This run looks like it was canceled.","vocab.reason_code.floor_time_too_short":"Floor-cleaning time was too short for a real run.","vocab.reason_code.early_return_likely_cancelled":"The vacuum returned early, so this run was likely canceled.","vocab.reason_code.short_test_cancel":"Looks like a short test run that was canceled early.","vocab.reason_code.manual_test_run":"Marked as a manual test run.","vocab.reason_code.false_completion":"This run appears to have ended before cleaning really completed.","vocab.reason_code.bad_room_attribution":"Room attribution for this run looks unreliable.","vocab.reason_code.interrupted_run":"This run appears to have been interrupted.","vocab.reason_code.extreme_idle_wall":"Held from learning \u2014 an unusually long idle stretch off the dock, so it does not define a room baseline. Restore it if the run was legitimate.","setup.panel_name_placeholder":"Vacuum Agent","order_modal.move_item":"Move {label}","order_modal.currently":"Currently","order_modal.after_move":"After move","order_modal.move_to_position":"Move to position","rooms.trouble_missed":{one:"Missed {miss}\xD7 of {count} run",other:"Missed {miss}\xD7 of {count} runs"},"vocab.setting_field.clean_mode":"Clean Mode","vocab.setting_field.fan_speed":"Fan Speed","vocab.setting_field.water_level":"Water Level","vocab.setting_field.clean_intensity":"Cleaning Path","vocab.setting_field.clean_passes":"Cleaning Passes","vocab.setting_field.edge_mopping":"Edge Mopping","vocab.snapshot_reason.no_learning_data":"No learned history is available yet.","vocab.compose_shape.rect":"rectangle","vocab.compose_shape.circle":"circle","vocab.obstacle_type.cable":"cable","vocab.obstacle_type.pet_waste":"pet waste","vocab.obstacle_type.shoes":"shoes","vocab.obstacle_type.poop":"poop","vocab.obstacle_type.pedestal":"pedestal","vocab.obstacle_type.extension_cord":"extension cord","vocab.obstacle_type.weighing_scale":"weighing scale","vocab.obstacle_type.clothes":"clothes","vocab.obstacle_type.dustpan":"dustpan","vocab.obstacle_type.furniture_crossbar":"furniture with a crossbar","vocab.obstacle_type.pet":"pet","vocab.obstacle_type.fabric_paper_balls":"fabric or paper balls","vocab.token_type.color":"color","vocab.token_type.text":"text","vocab.token_type.lengths":"lengths","vocab.token_type.shadow":"shadow","vocab.token_type.size":"size","vocab.token_type.number":"number","vocab.token_type.duration":"duration","vocab.token_type.motion":"motion","vocab.token_type.typography":"typography","vocab.token_type.easing":"easing","vocab.theme_token.evcc_accent":"Accent","vocab.theme_token.evcc_accent_soft":"Accent Soft","vocab.theme_token.evcc_text_muted":"Text Muted","vocab.theme_token.evcc_text_on_accent":"Text On Accent","vocab.theme_token.evcc_text_primary":"Text Primary","vocab.theme_token.evcc_text_secondary":"Text Secondary","vocab.theme_token.evcc_text_strong":"Text Strong","vocab.theme_token.evcc_bg_input":"BG Input","vocab.theme_token.evcc_card_frame_background":"Frame Background","vocab.theme_token.evcc_card_frame_border_color":"Frame Border Colour","vocab.theme_token.evcc_card_frame_border_width":"Frame Border Width","vocab.theme_token.evcc_card_frame_shadow":"Frame Shadow","vocab.theme_token.evcc_card_action_glow":"Action Glow","vocab.theme_token.evcc_card_field_gap":"Field Gap","vocab.theme_token.evcc_card_font_scale":"Text Scale","vocab.theme_token.evcc_card_header_padding":"Header Padding","vocab.theme_token.evcc_card_row_padding":"Row Padding","vocab.theme_token.evcc_card_section_padding":"Section Padding","vocab.theme_token.evcc_card_gap":"Card Gap","vocab.theme_token.evcc_card_min_height":"Card Min Height","vocab.theme_token.evcc_card_padding":"Card Padding","vocab.theme_token.evcc_panel_bg":"Panel BG","vocab.theme_token.evcc_surface_action":"Surface Action","vocab.theme_token.evcc_surface_action_hover":"Surface Action Hover","vocab.theme_token.evcc_surface_base":"Surface Base","vocab.theme_token.evcc_surface_card":"Surface Card","vocab.theme_token.evcc_surface_chip":"Surface Chip","vocab.theme_token.evcc_surface_input":"Surface Input","vocab.theme_token.evcc_surface_overlay":"Surface Overlay","vocab.theme_token.evcc_surface_panel":"Surface Panel","vocab.theme_token.evcc_surface_raised":"Surface Raised","vocab.theme_token.evcc_surface_subtle":"Surface Subtle","vocab.theme_token.evcc_surface_sunken":"Surface Sunken","vocab.theme_token.evcc_surface_warning":"Surface Warning","vocab.theme_token.evcc_border_default":"Border Default","vocab.theme_token.evcc_border_strong":"Border Strong","vocab.theme_token.evcc_border_subtle":"Border Subtle","vocab.theme_token.evcc_border_warning":"Border Warning","vocab.theme_token.evcc_shadow_card":"Shadow Card","vocab.theme_token.evcc_shadow_hover":"Shadow Hover","vocab.theme_token.evcc_chip_active_bg":"Chip Active BG","vocab.theme_token.evcc_chip_active_border":"Chip Active Border","vocab.theme_token.evcc_chip_active_text":"Chip Active Text","vocab.theme_token.evcc_chip_bg":"Chip BG","vocab.theme_token.evcc_chip_border":"Chip Border","vocab.theme_token.evcc_chip_excluded_bg":"Chip Excluded BG","vocab.theme_token.evcc_chip_excluded_border":"Chip Excluded Border","vocab.theme_token.evcc_chip_excluded_text":"Chip Excluded Text","vocab.theme_token.evcc_chip_font_size":"Chip Font Size","vocab.theme_token.evcc_chip_font_weight":"Chip Font Weight","vocab.theme_token.evcc_chip_gap":"Chip Gap","vocab.theme_token.evcc_chip_height":"Chip Height","vocab.theme_token.evcc_chip_hover_bg":"Chip Hover BG","vocab.theme_token.evcc_chip_hover_border":"Chip Hover Border","vocab.theme_token.evcc_chip_hover_text":"Chip Hover Text","vocab.theme_token.evcc_chip_icon_height":"Chip Icon Height","vocab.theme_token.evcc_chip_icon_padding":"Chip Icon Padding","vocab.theme_token.evcc_chip_icon_size":"Chip Icon Size","vocab.theme_token.evcc_chip_included_bg":"Chip Included BG","vocab.theme_token.evcc_chip_included_border":"Chip Included Border","vocab.theme_token.evcc_chip_included_text":"Chip Included Text","vocab.theme_token.evcc_chip_neutral_bg":"Chip Neutral BG","vocab.theme_token.evcc_chip_padding":"Chip Padding","vocab.theme_token.evcc_chip_radius":"Chip Radius","vocab.theme_token.evcc_chip_success_bg":"Chip Success BG","vocab.theme_token.evcc_chip_success_border":"Chip Success Border","vocab.theme_token.evcc_chip_success_text":"Chip Success Text","vocab.theme_token.evcc_chip_text":"Chip Text","vocab.theme_token.evcc_chip_warning_bg":"Chip Warning BG","vocab.theme_token.evcc_chip_warning_border":"Chip Warning Border","vocab.theme_token.evcc_chip_warning_text":"Chip Warning Text","vocab.theme_token.evcc_profile_chip_bg":"Profile Chip BG","vocab.theme_token.evcc_profile_chip_border":"Profile Chip Border","vocab.theme_token.evcc_profile_chip_custom_bg":"Profile Chip Custom BG","vocab.theme_token.evcc_profile_chip_custom_border":"Profile Chip Custom Border","vocab.theme_token.evcc_profile_chip_custom_text":"Profile Chip Custom Text","vocab.theme_token.evcc_profile_chip_text":"Profile Chip Text","vocab.theme_token.evcc_room_chip_bg":"Room Chip BG","vocab.theme_token.evcc_room_chip_border":"Room Chip Border","vocab.theme_token.evcc_room_chip_text":"Room Chip Text","vocab.theme_token.evcc_room_fill_1":"Map Room Color 1","vocab.theme_token.evcc_room_fill_2":"Map Room Color 2","vocab.theme_token.evcc_room_fill_3":"Map Room Color 3","vocab.theme_token.evcc_room_fill_4":"Map Room Color 4","vocab.theme_token.evcc_room_fill_5":"Map Room Color 5","vocab.theme_token.evcc_room_fill_6":"Map Room Color 6","vocab.theme_token.evcc_room_fill_7":"Map Room Color 7","vocab.theme_token.evcc_room_fill_8":"Map Room Color 8","vocab.theme_token.evcc_room_fill_9":"Map Room Color 9","vocab.theme_token.evcc_room_fill_10":"Map Room Color 10","vocab.theme_token.evcc_room_fill_11":"Map Room Color 11","vocab.theme_token.evcc_room_fill_12":"Map Room Color 12","vocab.theme_token.evcc_room_fill_opacity":"Room Card Opacity","vocab.theme_token.evcc_room_grid_columns":"Room Grid Columns","vocab.theme_token.evcc_room_grid_gap":"Room Grid Gap","vocab.theme_token.evcc_room_grid_min":"Room Grid Min","vocab.theme_token.evcc_map_background":"Map Background","vocab.theme_token.evcc_map_label_bg":"Map Label Background","vocab.theme_token.evcc_map_label_text":"Map Label Text","vocab.theme_token.evcc_map_label_text_selected":"Map Label Text (Selected)","vocab.theme_token.evcc_map_label_order_text":"Map Order Badge Text","vocab.theme_token.evcc_map_tooltip_bg":"Map Tooltip Background","vocab.theme_token.evcc_map_tooltip_border":"Map Tooltip Border","vocab.theme_token.evcc_map_tooltip_text":"Map Tooltip Text","vocab.theme_token.evcc_map_tooltip_hint":"Map Tooltip Hint Text","vocab.theme_token.evcc_map_compose_selected_stroke":"Composer Selected Outline","vocab.theme_token.evcc_map_compose_cut_fill":"Composer Cutout Fill","vocab.theme_token.evcc_map_compose_cut_selected_fill":"Composer Cutout Fill (Selected)","vocab.theme_token.evcc_map_vertex_selected_glow":"Composer Selected Vertex Glow","vocab.theme_token.evcc_map_ov_current":"Overlay: Current Room","vocab.theme_token.evcc_map_ov_nogo":"Overlay: No-Go Zone","vocab.theme_token.evcc_map_ov_nomop":"Overlay: No-Mop Zone","vocab.theme_token.evcc_map_ov_wall":"Overlay: Virtual Wall","vocab.theme_token.evcc_map_ov_zone":"Overlay: Saved Zone","vocab.theme_token.evcc_map_ov_path":"Overlay: Cleaning Path","vocab.theme_token.evcc_map_ov_robot":"Overlay: Robot Marker","vocab.theme_token.evcc_map_ov_dock":"Overlay: Dock Marker","vocab.theme_token.evcc_map_ov_obstacle":"Overlay: Obstacle Marker","vocab.theme_token.evcc_map_ov_area_text":"Overlay: Area Label Text","vocab.theme_token.evcc_floor_textures_card_enabled":"Card Textures Enabled (0/1)","vocab.theme_token.evcc_floor_textures_map_enabled":"Map Textures Enabled (0/1)","vocab.theme_token.evcc_floor_texture_opacity_card":"Card Texture Opacity (all)","vocab.theme_token.evcc_floor_texture_opacity_map":"Map Texture Opacity (all)","vocab.theme_token.evcc_floor_texture_map_rotate":"Map Texture Rotation (deg)","vocab.theme_token.evcc_floor_tile_base":"Tile Base Color","vocab.theme_token.evcc_floor_tile_grout":"Tile Grout Color","vocab.theme_token.evcc_floor_tile_accent":"Tile Grout Line Color","vocab.theme_token.evcc_floor_tile_opacity_card":"Tile Card Opacity","vocab.theme_token.evcc_floor_tile_face_opacity":"Tile Base Layer Opacity","vocab.theme_token.evcc_floor_tile_grout_opacity":"Tile Grout Layer Opacity","vocab.theme_token.evcc_floor_tile_line_opacity":"Tile Grout Line Layer Opacity","vocab.theme_token.evcc_floor_wood_base":"Wood Base Color","vocab.theme_token.evcc_floor_wood_accent":"Wood Grain & Seam Color","vocab.theme_token.evcc_floor_wood_opacity_card":"Wood Card Opacity","vocab.theme_token.evcc_floor_wood_depth_opacity":"Wood Depth Layer Opacity","vocab.theme_token.evcc_floor_wood_grain_opacity":"Wood Grain Layer Opacity","vocab.theme_token.evcc_floor_wood_seam_opacity":"Wood Seam Layer Opacity","vocab.theme_token.evcc_floor_marble_base":"Marble Base Color","vocab.theme_token.evcc_floor_marble_micro":"Marble Micro Color","vocab.theme_token.evcc_floor_marble_accent":"Marble Vein Color","vocab.theme_token.evcc_floor_marble_opacity_card":"Marble Card Opacity","vocab.theme_token.evcc_floor_marble_base_opacity":"Marble Base Layer Opacity","vocab.theme_token.evcc_floor_marble_micro_opacity":"Marble Micro Layer Opacity","vocab.theme_token.evcc_floor_marble_vein_opacity":"Marble Vein Opacity (master)","vocab.theme_token.evcc_floor_marble_vein_blur":"Marble Vein Blur (master, px)","vocab.theme_token.evcc_floor_marble_vein_major_opacity":"Marble Major Vein Opacity +/-","vocab.theme_token.evcc_floor_marble_vein_minor_opacity":"Marble Minor Vein Opacity +/-","vocab.theme_token.evcc_floor_marble_vein_major_blur":"Marble Major Vein Blur +/- (px)","vocab.theme_token.evcc_floor_marble_vein_minor_blur":"Marble Minor Vein Blur +/- (px)","vocab.theme_token.evcc_floor_marble_vein_minor_light":"Marble Minor Vein Lighten (L+)","vocab.theme_token.evcc_floor_marble_vein_minor_chroma":"Marble Minor Vein Saturation (xC)","vocab.theme_token.evcc_floor_marble_vein_minor_hue":"Marble Minor Vein Hue Shift (deg)","vocab.theme_token.evcc_floor_concrete_base":"Concrete Base Color","vocab.theme_token.evcc_floor_concrete_accent":"Concrete Micro Color","vocab.theme_token.evcc_floor_concrete_opacity_card":"Concrete Card Opacity","vocab.theme_token.evcc_floor_concrete_broad_opacity":"Concrete Base Layer Opacity","vocab.theme_token.evcc_floor_concrete_micro_opacity":"Concrete Micro Layer Opacity","vocab.theme_token.evcc_floor_carpet_low_base":"Carpet Low Base Color","vocab.theme_token.evcc_floor_carpet_low_weave":"Carpet Low Weave Color","vocab.theme_token.evcc_floor_carpet_low_opacity_card":"Carpet Low Card Opacity","vocab.theme_token.evcc_floor_carpet_low_base_opacity":"Carpet Low Base Layer Opacity","vocab.theme_token.evcc_floor_carpet_low_weave_opacity":"Carpet Low Weave Layer Opacity","vocab.theme_token.evcc_floor_carpet_high_base":"Carpet High Base Color","vocab.theme_token.evcc_floor_carpet_high_weave":"Carpet High Weave Color","vocab.theme_token.evcc_floor_carpet_high_opacity_card":"Carpet High Card Opacity","vocab.theme_token.evcc_floor_carpet_high_base_opacity":"Carpet High Base Layer Opacity","vocab.theme_token.evcc_floor_carpet_high_weave_opacity":"Carpet High Weave Layer Opacity","vocab.theme_token.evcc_floor_granite_light_base":"Granite Base Color","vocab.theme_token.evcc_floor_granite_light_aggregate":"Granite Aggregate Color","vocab.theme_token.evcc_floor_granite_light_opacity_card":"Granite Card Opacity","vocab.theme_token.evcc_floor_granite_light_base_opacity":"Granite Base Layer Opacity","vocab.theme_token.evcc_floor_granite_light_aggregate_opacity":"Granite Aggregate Layer Opacity","vocab.theme_token.evcc_drag_opacity":"Drag Opacity","vocab.theme_token.evcc_drag_scale":"Drag Scale","vocab.theme_token.evcc_drag_shadow":"Drag Shadow","vocab.theme_token.evcc_order_chip_bg":"Order Chip BG","vocab.theme_token.evcc_order_chip_border":"Order Chip Border","vocab.theme_token.evcc_order_chip_text":"Order Chip Text","vocab.theme_token.evcc_order_feedback_border":"Order Feedback Border","vocab.theme_token.evcc_order_target_outline":"Order Target Outline","vocab.theme_token.evcc_progress_complete":"Progress Complete","vocab.theme_token.evcc_progress_fill":"Progress Fill","vocab.theme_token.evcc_queue_chip_bg":"Queue Chip BG","vocab.theme_token.evcc_queue_chip_border":"Queue Chip Border","vocab.theme_token.evcc_queue_chip_gap":"Queue Chip Gap","vocab.theme_token.evcc_queue_chip_text":"Queue Chip Text","vocab.theme_token.evcc_queue_completed_bg":"Queue Completed BG","vocab.theme_token.evcc_queue_completed_border":"Queue Completed Border","vocab.theme_token.evcc_queue_completed_opacity":"Queue Completed Opacity","vocab.theme_token.evcc_queue_completed_text":"Queue Completed Text","vocab.theme_token.evcc_queue_current_bg":"Queue Current BG","vocab.theme_token.evcc_queue_current_border":"Queue Current Border","vocab.theme_token.evcc_queue_current_glow":"Queue Current Glow","vocab.theme_token.evcc_queue_current_text":"Queue Current Text","vocab.theme_token.evcc_queue_hover_bg":"Queue Hover BG","vocab.theme_token.evcc_queue_hover_border":"Queue Hover Border","vocab.theme_token.evcc_queue_hover_text":"Queue Hover Text","vocab.theme_token.evcc_queue_inferred_bg":"Queue Inferred BG","vocab.theme_token.evcc_queue_inferred_border":"Queue Inferred Border","vocab.theme_token.evcc_queue_inferred_glow":"Queue Inferred Glow","vocab.theme_token.evcc_queue_inferred_text":"Queue Inferred Text","vocab.theme_token.evcc_queue_order_bg":"Queue Order BG","vocab.theme_token.evcc_queue_order_border":"Queue Order Border","vocab.theme_token.evcc_queue_order_text":"Queue Order Text","vocab.theme_token.evcc_queue_pending_bg":"Queue Pending BG","vocab.theme_token.evcc_queue_pending_border":"Queue Pending Border","vocab.theme_token.evcc_queue_pending_opacity":"Queue Pending Opacity","vocab.theme_token.evcc_queue_pending_text":"Queue Pending Text","vocab.theme_token.evcc_queue_skipped_bg":"Queue Skipped BG","vocab.theme_token.evcc_queue_skipped_border":"Queue Skipped Border","vocab.theme_token.evcc_queue_skipped_text":"Queue Skipped Text","vocab.theme_token.evcc_reorder_feedback_duration":"Reorder Feedback Duration","vocab.theme_token.evcc_reorder_flip_easing":"Reorder Flip Easing","vocab.theme_token.evcc_color_cleaning":"Color Cleaning","vocab.theme_token.evcc_color_docked":"Color Docked","vocab.theme_token.evcc_color_error":"Color Error","vocab.theme_token.evcc_color_idle":"Color Idle","vocab.theme_token.evcc_confidence_high_bg":"Confidence High BG","vocab.theme_token.evcc_confidence_high_border":"Confidence High Border","vocab.theme_token.evcc_confidence_high_text":"Confidence High Text","vocab.theme_token.evcc_confidence_low_bg":"Confidence Low BG","vocab.theme_token.evcc_confidence_low_border":"Confidence Low Border","vocab.theme_token.evcc_confidence_low_text":"Confidence Low Text","vocab.theme_token.evcc_confidence_medium_bg":"Confidence Medium BG","vocab.theme_token.evcc_confidence_medium_border":"Confidence Medium Border","vocab.theme_token.evcc_confidence_medium_text":"Confidence Medium Text","vocab.theme_token.evcc_sem_error":"Sem Error","vocab.theme_token.evcc_sem_info":"Sem Info","vocab.theme_token.evcc_sem_success":"Sem Success","vocab.theme_token.evcc_sem_warning":"Sem Warning","vocab.theme_token.evcc_status_cleaning_bg":"Status Cleaning BG","vocab.theme_token.evcc_status_cleaning_border":"Status Cleaning Border","vocab.theme_token.evcc_status_cleaning_text":"Status Cleaning Text","vocab.theme_token.evcc_status_dot_charging":"Status Dot Charging","vocab.theme_token.evcc_status_dot_cleaning":"Status Dot Cleaning","vocab.theme_token.evcc_status_dot_docked":"Status Dot Docked","vocab.theme_token.evcc_status_dot_error":"Status Dot Error","vocab.theme_token.evcc_status_dot_idle":"Status Dot Idle","vocab.theme_token.evcc_status_dot_offline":"Status Dot Offline","vocab.theme_token.evcc_status_dot_paused":"Status Dot Paused","vocab.theme_token.evcc_status_dot_returning":"Status Dot Returning","vocab.theme_token.evcc_status_dot_shadow":"Status Dot Shadow","vocab.theme_token.evcc_status_dot_unavailable":"Status Dot Unavailable","vocab.theme_token.evcc_status_pulse_duration":"Status Pulse Duration","vocab.theme_token.evcc_estimate_default_bg":"Estimate Default BG","vocab.theme_token.evcc_estimate_default_border":"Estimate Default Border","vocab.theme_token.evcc_estimate_default_text":"Estimate Default Text","vocab.theme_token.evcc_estimate_learned_bg":"Estimate Learned BG","vocab.theme_token.evcc_estimate_learned_border":"Estimate Learned Border","vocab.theme_token.evcc_estimate_learned_text":"Estimate Learned Text","vocab.theme_token.evcc_learning_anim_duration_fast":"Learning Anim Duration Fast","vocab.theme_token.evcc_learning_anim_duration_normal":"Learning Anim Duration Normal","vocab.theme_token.evcc_learning_anim_duration_slow":"Learning Anim Duration Slow","vocab.theme_token.evcc_learning_anim_ease":"Learning Anim Ease","vocab.theme_token.evcc_learning_chip_font_size":"Learning Chip Font Size","vocab.theme_token.evcc_learning_chip_font_weight":"Learning Chip Font Weight","vocab.theme_token.evcc_learning_chip_radius":"Learning Chip Radius","vocab.theme_token.evcc_learning_confidence_high_bg":"Learning Confidence High BG","vocab.theme_token.evcc_learning_confidence_high_border":"Learning Confidence High Border","vocab.theme_token.evcc_learning_confidence_high_gradient":"Learning Confidence High Gradient","vocab.theme_token.evcc_learning_confidence_high_text":"Learning Confidence High Text","vocab.theme_token.evcc_learning_confidence_low_border":"Learning Confidence Low Border","vocab.theme_token.evcc_learning_confidence_low_gradient":"Learning Confidence Low Gradient","vocab.theme_token.evcc_learning_confidence_low_text":"Learning Confidence Low Text","vocab.theme_token.evcc_learning_confidence_medium_bg":"Learning Confidence Medium BG","vocab.theme_token.evcc_learning_confidence_medium_border":"Learning Confidence Medium Border","vocab.theme_token.evcc_learning_confidence_medium_gradient":"Learning Confidence Medium Gradient","vocab.theme_token.evcc_learning_confidence_medium_text":"Learning Confidence Medium Text","vocab.theme_token.evcc_learning_confidence_neutral_border":"Learning Confidence Neutral Border","vocab.theme_token.evcc_learning_confidence_neutral_gradient":"Learning Confidence Neutral Gradient","vocab.theme_token.evcc_learning_confidence_neutral_text":"Learning Confidence Neutral Text","vocab.theme_token.evcc_learning_note_text":"Learning Note Text","vocab.theme_token.evcc_learning_panel_bg":"Learning Panel BG","vocab.theme_token.evcc_learning_panel_border":"Learning Panel Border","vocab.theme_token.evcc_learning_panel_shadow":"Learning Panel Shadow","vocab.theme_token.evcc_learning_reanchor_border":"Learning Reanchor Border","vocab.theme_token.evcc_learning_reanchor_highlight":"Learning Reanchor Highlight","vocab.theme_token.evcc_learning_text_muted":"Learning Text Muted","vocab.theme_token.evcc_learning_text_primary":"Learning Text Primary","vocab.theme_token.evcc_learning_text_secondary":"Learning Text Secondary","vocab.theme_token.evcc_learning_warning_text":"Learning Warning Text","vocab.theme_token.evcc_modal_accent":"Modal Accent","vocab.theme_token.evcc_modal_accent_bg":"Modal Accent BG","vocab.theme_token.evcc_modal_accent_border":"Modal Accent Border","vocab.theme_token.evcc_modal_accent_text":"Modal Accent Text","vocab.theme_token.evcc_modal_backdrop_bg":"Modal Backdrop BG","vocab.theme_token.evcc_modal_backdrop_blur":"Modal Backdrop Blur","vocab.theme_token.evcc_modal_bg":"Modal BG","vocab.theme_token.evcc_modal_border":"Modal Border","vocab.theme_token.evcc_modal_border_default":"Modal Border Default","vocab.theme_token.evcc_modal_border_strong":"Modal Border Strong","vocab.theme_token.evcc_modal_border_subtle":"Modal Border Subtle","vocab.theme_token.evcc_modal_chip_active_bg":"Modal Chip Active BG","vocab.theme_token.evcc_modal_chip_active_border":"Modal Chip Active Border","vocab.theme_token.evcc_modal_chip_active_text":"Modal Chip Active Text","vocab.theme_token.evcc_modal_chip_bg":"Modal Chip BG","vocab.theme_token.evcc_modal_chip_border":"Modal Chip Border","vocab.theme_token.evcc_modal_chip_hover_bg":"Modal Chip Hover BG","vocab.theme_token.evcc_modal_chip_hover_border":"Modal Chip Hover Border","vocab.theme_token.evcc_modal_chip_hover_text":"Modal Chip Hover Text","vocab.theme_token.evcc_modal_chip_text":"Modal Chip Text","vocab.theme_token.evcc_modal_footer_bg":"Modal Footer BG","vocab.theme_token.evcc_modal_header_bg":"Modal Header BG","vocab.theme_token.evcc_modal_input_bg":"Modal Input BG","vocab.theme_token.evcc_modal_padding":"Modal Padding","vocab.theme_token.evcc_modal_radius":"Modal Radius","vocab.theme_token.evcc_modal_section_gap":"Modal Section Gap","vocab.theme_token.evcc_modal_shadow":"Modal Shadow","vocab.theme_token.evcc_modal_surface_input":"Modal Surface Input","vocab.theme_token.evcc_modal_surface_panel":"Modal Surface Panel","vocab.theme_token.evcc_modal_surface_section":"Modal Surface Section","vocab.theme_token.evcc_modal_text_muted":"Modal Text Muted","vocab.theme_token.evcc_modal_text_primary":"Modal Text Primary","vocab.theme_token.evcc_modal_text_secondary":"Modal Text Secondary","vocab.theme_token.evcc_modal_warning_bg":"Modal Warning BG","vocab.theme_token.evcc_modal_warning_border":"Modal Warning Border","vocab.theme_token.evcc_modal_warning_text":"Modal Warning Text","vocab.theme_token.evcc_animal_eye_good":"Eye \u2014 Good (>50% battery)","vocab.theme_token.evcc_animal_eye_mid":"Eye \u2014 Mid (25\u201350%)","vocab.theme_token.evcc_animal_eye_warn":"Eye \u2014 Warn (15\u201325%)","vocab.theme_token.evcc_animal_eye_low":"Eye \u2014 Low (\u226415%)","vocab.theme_token.evcc_animal_eye_charging":"Eye \u2014 Charging (pulses)","vocab.theme_token.evcc_animal_fur":"Fur (all animals)","vocab.theme_token.evcc_animal_fur_shadow":"Fur Shadow (all)","vocab.theme_token.evcc_animal_fur_highlight":"Fur Highlight (all)","vocab.theme_token.evcc_animal_eye":"Eye Base (all)","vocab.theme_token.evcc_animal_pupil":"Pupil (all)","vocab.theme_token.evcc_animal_nose":"Nose (all)","vocab.theme_token.evcc_animal_whisker":"Whisker (all)","vocab.theme_token.evcc_animal_ear_inner":"Ear Inner (all)","vocab.theme_token.evcc_animal_white_tip":"White Tip / Accent (all)","vocab.theme_token.evcc_animal_cat_eye_good":"Eye \u2014 Good","vocab.theme_token.evcc_animal_cat_eye_mid":"Eye \u2014 Mid","vocab.theme_token.evcc_animal_cat_eye_warn":"Eye \u2014 Warn","vocab.theme_token.evcc_animal_cat_eye_low":"Eye \u2014 Low","vocab.theme_token.evcc_animal_cat_eye_charging":"Eye \u2014 Charging","vocab.theme_token.evcc_animal_cat_fur":"Fur","vocab.theme_token.evcc_animal_cat_fur_shadow":"Fur Shadow","vocab.theme_token.evcc_animal_cat_fur_highlight":"Fur Highlight","vocab.theme_token.evcc_animal_cat_eye":"Eye Base","vocab.theme_token.evcc_animal_cat_pupil":"Pupil","vocab.theme_token.evcc_animal_cat_nose":"Nose","vocab.theme_token.evcc_animal_cat_whisker":"Whisker","vocab.theme_token.evcc_animal_cat_ear_inner":"Ear Inner","vocab.theme_token.evcc_animal_cat_white_tip":"White Tip / Accent","vocab.theme_token.evcc_animal_dog_eye_good":"Eye \u2014 Good","vocab.theme_token.evcc_animal_dog_eye_mid":"Eye \u2014 Mid","vocab.theme_token.evcc_animal_dog_eye_warn":"Eye \u2014 Warn","vocab.theme_token.evcc_animal_dog_eye_low":"Eye \u2014 Low","vocab.theme_token.evcc_animal_dog_eye_charging":"Eye \u2014 Charging","vocab.theme_token.evcc_animal_dog_fur":"Fur","vocab.theme_token.evcc_animal_dog_fur_shadow":"Fur Shadow","vocab.theme_token.evcc_animal_dog_fur_highlight":"Fur Highlight","vocab.theme_token.evcc_animal_dog_eye":"Eye Base","vocab.theme_token.evcc_animal_dog_pupil":"Pupil","vocab.theme_token.evcc_animal_dog_nose":"Nose","vocab.theme_token.evcc_animal_dog_whisker":"Whisker","vocab.theme_token.evcc_animal_dog_ear_inner":"Ear Inner","vocab.theme_token.evcc_animal_dog_white_tip":"White Tip / Accent","vocab.theme_token.evcc_animal_raccoon_eye_good":"Eye \u2014 Good","vocab.theme_token.evcc_animal_raccoon_eye_mid":"Eye \u2014 Mid","vocab.theme_token.evcc_animal_raccoon_eye_warn":"Eye \u2014 Warn","vocab.theme_token.evcc_animal_raccoon_eye_low":"Eye \u2014 Low","vocab.theme_token.evcc_animal_raccoon_eye_charging":"Eye \u2014 Charging","vocab.theme_token.evcc_animal_raccoon_fur":"Fur","vocab.theme_token.evcc_animal_raccoon_fur_shadow":"Fur Shadow","vocab.theme_token.evcc_animal_raccoon_fur_highlight":"Fur Highlight","vocab.theme_token.evcc_animal_raccoon_eye":"Eye Base","vocab.theme_token.evcc_animal_raccoon_pupil":"Pupil","vocab.theme_token.evcc_animal_raccoon_nose":"Nose","vocab.theme_token.evcc_animal_raccoon_whisker":"Whisker","vocab.theme_token.evcc_animal_raccoon_ear_inner":"Ear Inner","vocab.theme_token.evcc_animal_raccoon_white_tip":"White Tip / Accent","vocab.theme_token.evcc_animal_parrot_eye_good":"Eye \u2014 Good","vocab.theme_token.evcc_animal_parrot_eye_mid":"Eye \u2014 Mid","vocab.theme_token.evcc_animal_parrot_eye_warn":"Eye \u2014 Warn","vocab.theme_token.evcc_animal_parrot_eye_low":"Eye \u2014 Low","vocab.theme_token.evcc_animal_parrot_eye_charging":"Eye \u2014 Charging","vocab.theme_token.evcc_animal_parrot_fur":"Fur","vocab.theme_token.evcc_animal_parrot_fur_shadow":"Fur Shadow","vocab.theme_token.evcc_animal_parrot_fur_highlight":"Fur Highlight","vocab.theme_token.evcc_animal_parrot_eye":"Eye Base","vocab.theme_token.evcc_animal_parrot_pupil":"Pupil","vocab.theme_token.evcc_animal_parrot_nose":"Nose","vocab.theme_token.evcc_animal_parrot_whisker":"Whisker","vocab.theme_token.evcc_animal_parrot_ear_inner":"Ear Inner","vocab.theme_token.evcc_animal_parrot_white_tip":"White Tip / Accent","vocab.theme_token.evcc_animal_snake_eye_good":"Eye \u2014 Good","vocab.theme_token.evcc_animal_snake_eye_mid":"Eye \u2014 Mid","vocab.theme_token.evcc_animal_snake_eye_warn":"Eye \u2014 Warn","vocab.theme_token.evcc_animal_snake_eye_low":"Eye \u2014 Low","vocab.theme_token.evcc_animal_snake_eye_charging":"Eye \u2014 Charging","vocab.theme_token.evcc_animal_snake_fur":"Fur","vocab.theme_token.evcc_animal_snake_fur_shadow":"Fur Shadow","vocab.theme_token.evcc_animal_snake_fur_highlight":"Fur Highlight","vocab.theme_token.evcc_animal_snake_eye":"Eye Base","vocab.theme_token.evcc_animal_snake_pupil":"Pupil","vocab.theme_token.evcc_animal_snake_nose":"Nose","vocab.theme_token.evcc_animal_snake_whisker":"Whisker","vocab.theme_token.evcc_animal_snake_ear_inner":"Ear Inner","vocab.theme_token.evcc_animal_snake_white_tip":"White Tip / Accent","vocab.theme_token.evcc_font_family":"Font Family","vocab.theme_token.evcc_gap":"Gap","vocab.theme_token.evcc_grid_gap":"Grid Gap","vocab.theme_token.evcc_hover_lift":"Hover Lift","vocab.theme_token.evcc_pad":"Pad","vocab.theme_token.evcc_press_scale":"Press Scale","vocab.theme_token.evcc_radius_card":"Radius Card","vocab.theme_token.evcc_radius_chip":"Radius Chip","vocab.theme_token.evcc_radius_inner":"Radius Inner","vocab.theme_token.evcc_radius_panel":"Radius Panel","vocab.theme_token.evcc_section_gap":"Section Gap","vocab.theme_token.evcc_space_lg":"Space Lg","vocab.theme_token.evcc_space_md":"Space Md","vocab.theme_token.evcc_space_sm":"Space Sm","vocab.theme_token.evcc_space_xs":"Space Xs","vocab.theme_token.evcc_transition_normal":"Transition Normal","vocab.theme_group.app_shell_typography":"App Shell & Typography","vocab.theme_group.cards_surfaces":"Cards & Surfaces","vocab.theme_group.borders_shadows":"Borders & Shadows","vocab.theme_group.chips":"Chips","vocab.theme_group.room_cards":"Room Cards","vocab.theme_group.dashboard_cards":"Dashboard Cards","vocab.theme_group.map":"Map","vocab.theme_group.floor_textures":"Floor Textures","vocab.theme_group.floor_textures_tile":"Tile","vocab.theme_group.floor_textures_wood":"Wood","vocab.theme_group.floor_textures_marble":"Marble","vocab.theme_group.floor_textures_concrete":"Concrete","vocab.theme_group.floor_textures_carpet_low":"Carpet Low","vocab.theme_group.floor_textures_carpet_high":"Carpet High","vocab.theme_group.floor_textures_granite":"Granite","vocab.theme_group.queue_ordering":"Queue & Ordering","vocab.theme_group.status_confidence_alerts":"Status, Confidence & Alerts","vocab.theme_group.learning_metrics":"Learning & Metrics","vocab.theme_group.modals_overlays":"Modals & Overlays","vocab.theme_group.animal_companion":"Animal Companion","vocab.theme_group.shared_foundations":"Shared Foundations","vocab.theme_facet.mode":"Mode","vocab.theme_facet.accent":"Accent","vocab.theme_facet.temperature":"Temp","vocab.theme_facet.surface":"Surface","vocab.theme_facet.contrast":"Contrast","vocab.theme_facet.a11y":"Access","vocab.theme_facet.cvd":"Best for","vocab.theme_facet.source":"Source","vocab.theme_tag.dark":"dark","vocab.theme_tag.light":"light","vocab.theme_tag.red":"red","vocab.theme_tag.orange":"orange","vocab.theme_tag.gold":"gold","vocab.theme_tag.green":"green","vocab.theme_tag.teal":"teal","vocab.theme_tag.cyan":"cyan","vocab.theme_tag.blue":"blue","vocab.theme_tag.purple":"purple","vocab.theme_tag.pink":"pink","vocab.theme_tag.mono":"mono","vocab.theme_tag.warm":"warm","vocab.theme_tag.cool":"cool","vocab.theme_tag.neutral":"neutral","vocab.theme_tag.deep":"deep","vocab.theme_tag.vivid":"vivid","vocab.theme_tag.muted":"muted","vocab.theme_tag.soft":"soft","vocab.theme_tag.high_contrast":"high-contrast","vocab.theme_tag.colorblind_safe":"colorblind-safe","vocab.theme_tag.red_green":"red-green","vocab.theme_tag.blue_yellow":"blue-yellow","vocab.theme_tag.core":"core","vocab.theme_tag.community":"community","vocab.theme_tag.generated":"generated","vocab.theme_tag.manual":"manual","vocab.theme_token.evcc_animal_fox_eye_good":"Eye \u2014 Good","vocab.theme_token.evcc_animal_fox_eye_mid":"Eye \u2014 Mid","vocab.theme_token.evcc_animal_fox_eye_warn":"Eye \u2014 Warn","vocab.theme_token.evcc_animal_fox_eye_low":"Eye \u2014 Low","vocab.theme_token.evcc_animal_fox_eye_charging":"Eye \u2014 Charging","vocab.theme_token.evcc_animal_fox_fur":"Fur","vocab.theme_token.evcc_animal_fox_fur_shadow":"Fur Shadow","vocab.theme_token.evcc_animal_fox_fur_highlight":"Fur Highlight","vocab.theme_token.evcc_animal_fox_eye":"Eye Base","vocab.theme_token.evcc_animal_fox_pupil":"Pupil","vocab.theme_token.evcc_animal_fox_nose":"Nose","vocab.theme_token.evcc_animal_fox_whisker":"Whisker","vocab.theme_token.evcc_animal_fox_ear_inner":"Ear Inner","vocab.theme_token.evcc_animal_fox_white_tip":"White Tip / Accent","vocab.theme_token.evcc_animal_mittens_eye_good":"Eye \u2014 Good","vocab.theme_token.evcc_animal_mittens_eye_mid":"Eye \u2014 Mid","vocab.theme_token.evcc_animal_mittens_eye_warn":"Eye \u2014 Warn","vocab.theme_token.evcc_animal_mittens_eye_low":"Eye \u2014 Low","vocab.theme_token.evcc_animal_mittens_eye_charging":"Eye \u2014 Charging","vocab.theme_token.evcc_animal_mittens_eye":"Eye Base","vocab.theme_token.evcc_card_dashboard_action_glow":"Action Glow","vocab.theme_token.evcc_card_dashboard_field_gap":"Field Gap","vocab.theme_token.evcc_card_dashboard_font_scale":"Text Scale","vocab.theme_token.evcc_card_dashboard_frame_border_width":"Frame Border Width","vocab.theme_token.evcc_card_dashboard_frame_shadow":"Frame Shadow","vocab.theme_token.evcc_card_dashboard_header_padding":"Header Padding","vocab.theme_token.evcc_card_dashboard_row_padding":"Row Padding","vocab.theme_token.evcc_card_dashboard_section_padding":"Section Padding","vocab.theme_token.evcc_card_profile_action_glow":"Action Glow","vocab.theme_token.evcc_card_profile_font_scale":"Text Scale","vocab.theme_token.evcc_card_profile_frame_border_width":"Frame Border Width","vocab.theme_token.evcc_card_profile_frame_shadow":"Frame Shadow","vocab.theme_token.evcc_card_room_action_glow":"Action Glow","vocab.theme_token.evcc_card_room_field_gap":"Field Gap","vocab.theme_token.evcc_card_room_font_scale":"Text Scale","vocab.theme_token.evcc_card_room_frame_background":"Frame Background","vocab.theme_token.evcc_card_room_frame_border_color":"Frame Border Colour","vocab.theme_token.evcc_card_dashboard_frame_background":"Frame Background","vocab.theme_token.evcc_card_dashboard_frame_border_color":"Frame Border Colour","vocab.theme_token.evcc_card_profile_frame_background":"Frame Background","vocab.theme_token.evcc_card_profile_frame_border_color":"Frame Border Colour","vocab.theme_token.evcc_card_room_frame_border_width":"Frame Border Width","vocab.theme_token.evcc_card_room_frame_shadow":"Frame Shadow","vocab.theme_token.evcc_card_room_header_padding":"Header Padding","vocab.theme_group.animal_companion_cat":"Cat","vocab.theme_group.animal_companion_dog":"Dog","vocab.theme_group.animal_companion_fox":"Fox","vocab.theme_group.animal_companion_parrot":"Parrot","vocab.theme_group.animal_companion_raccoon":"Raccoon","vocab.theme_group.animal_companion_snake":"Snake","vocab.theme_group.dashboard_cards_dashboard_mode":"Dashboard Mode","vocab.theme_group.dashboard_cards_profile":"Profile","vocab.theme_group.dashboard_cards_room":"Room","vocab.theme_group.rainbow_bridge":"Rainbow Bridge","job_summary.title":"Run summary","job_summary.open_aria":"Open run summary","job_summary.started":"Started","job_summary.elapsed":"Elapsed","job_summary.cleaning_time":"Cleaning time","job_summary.area":"Area cleaned","job_summary.battery":"Battery used","job_summary.recharged":{one:"Recharged once mid-run",other:"Recharged {count}\xD7 mid-run"},"job_summary.recharged_for":{one:"Recharged once mid-run \xB7 {duration}",other:"Recharged {count}\xD7 mid-run \xB7 {duration}"},"job_summary.room_cleaning":"Cleaning {duration}","job_summary.room_elapsed":"Elapsed {duration}","job_summary.room_no_result":"Not reached","job_summary.errors_count":{one:"Errors \u2014 1",other:"Errors \u2014 {count}"},"job_summary.source_dock":"Dock","job_summary.source_robot":"Robot","job_summary.source_unknown":"Source unknown","job_summary.recovered":"Recovered","job_summary.not_recovered":"Not recovered","job_summary.captured_from_app":"Captured from the app \u2014 some details are unavailable for runs this card did not start.","fault.eufy.base_station_clean_water_pump_electrical_fault":"Base station clean-water pump electrical fault","fault.eufy.base_station_clean_water_pump_not_responding":"Base station clean-water pump not responding","fault.eufy.base_station_clean_water_tank_not_connected":"Base station clean water tank not connected","fault.eufy.base_station_cleaning_tray_not_installed":"Base station cleaning tray not installed","fault.eufy.base_station_dirty_tank_full":"Base station dirty tank full","fault.eufy.base_station_dirty_tank_leak":"Base station dirty tank leak","fault.eufy.base_station_dirty_tank_missing":"Base station dirty tank missing","fault.eufy.base_station_dirty_water_pump_electrical_fault":"Base station dirty-water pump electrical fault","fault.eufy.base_station_dirty_water_pump_not_responding":"Base station dirty-water pump not responding","fault.eufy.base_station_dust_duct_blocked":"Base station dust duct blocked \u2014 clear it","fault.eufy.base_station_dust_leak":"Base station dust leak","fault.eufy.base_station_exploration_failed":"Base station exploration failed","fault.eufy.base_station_fan_overheat":"Base station fan overheat","fault.eufy.base_station_full_dirty_water_or_dirty_water_tank":"Base station full dirty water or dirty water tank not connected","fault.eufy.base_station_heater_not_responding":"Base station heater not responding","fault.eufy.base_station_low_clean_water":"Base station low clean water","fault.eufy.base_station_mop_dryer_electrical_fault":"Base station mop dryer electrical fault","fault.eufy.base_station_mop_dryer_heater_fault":"Base station mop dryer heater fault","fault.eufy.base_station_mop_dryer_not_responding":"Base station mop dryer not responding","fault.eufy.base_station_no_dust_bag_installed":"Base station no dust bag installed","fault.eufy.base_station_not_found":"Base station not found","fault.eufy.base_station_power_fault":"Base station power fault","fault.eufy.base_station_power_off":"Base station power off","fault.eufy.base_station_pressure_sensor_fault":"Base station pressure sensor fault","fault.eufy.base_station_temperature_sensor_not_responding":"Base station temperature sensor not responding","fault.eufy.base_station_tray_full":"Base station tray full","fault.eufy.base_station_tray_missing_or_full":"Base station tray missing or full","fault.eufy.base_station_water_valve_electrical_fault":"Base station water valve electrical fault","fault.eufy.battery_electrical_fault":"Battery electrical fault","fault.eufy.battery_fault":"Battery fault","fault.eufy.battery_not_responding":"Battery not responding","fault.eufy.battery_temperature_out_of_range":"Battery temperature out of range","fault.eufy.bluetooth_error":"Bluetooth error","fault.eufy.both_wheel_motors_electrical_fault":"Both wheel motors electrical fault","fault.eufy.both_wheel_motors_not_responding":"Both wheel motors not responding","fault.eufy.both_wheels_fault":"Both wheels fault","fault.eufy.both_wheels_jammed_check_for_tangled_hair_or_debris":"Both wheels jammed \u2014 check for tangled hair or debris","fault.eufy.bumper_stuck":"Bumper stuck","fault.eufy.camera_blocked":"Camera blocked","fault.eufy.camera_fault":"Camera fault","fault.eufy.camera_sensor_error":"Camera sensor error","fault.eufy.cannot_find_start_point":"Cannot find start point","fault.eufy.charge_temp_high":"Charge temp high","fault.eufy.charge_temp_low":"Charge temp low","fault.eufy.charging_current_too_high":"Charging current too high","fault.eufy.charging_current_too_low":"Charging current too low","fault.eufy.charging_voltage_fault":"Charging voltage fault","fault.eufy.clean_dust_collector":"Clean dust collector","fault.eufy.clean_tray_needs":"Clean tray needs clean","fault.eufy.clean_tray_not_installed":"Clean tray not installed","fault.eufy.clean_water_low":"Clean water low","fault.eufy.could_not_dock_something_reflective_is_confusing":"Could not dock \u2014 something reflective is confusing the dock sensor","fault.eufy.could_not_find_the_base_station":"Could not find the base station","fault.eufy.could_not_leave_the_base_station":"Could not leave the base station","fault.eufy.could_not_return_to_the_base_station_clear_the_area":"Could not return to the base station \u2014 clear the area","fault.eufy.depth_sensor_blocked":"Depth sensor blocked \u2014 wipe it clean","fault.eufy.depth_sensor_fault":"Depth sensor fault","fault.eufy.dirty_tank_full":"Dirty tank full","fault.eufy.discharge_current_too_high":"Discharge current too high","fault.eufy.discharge_temp_high":"Discharge temp high","fault.eufy.discharge_temp_low":"Discharge temp low","fault.eufy.dock_failed":"Dock failed","fault.eufy.docking_failed_no_power":"Docking failed (no power)","fault.eufy.docking_failed_wheel_stuck":"Docking failed (wheel stuck)","fault.eufy.drop_sensor_triggered":"Drop sensor triggered","fault.eufy.dust_bin_missing":"Dust bin missing","fault.eufy.dustbin_full_10h_reminder":"Dustbin full (10h reminder)","fault.eufy.dustbin_or_filter_missing":"Dustbin or filter missing","fault.eufy.entered_carpet":"Entered carpet","fault.eufy.entered_no_go_zone":"Entered no-go zone","fault.eufy.forbidden_area_detected":"Forbidden area detected","fault.eufy.front_roller_brush_jammed_check_for_tangled_hair":"Front roller brush jammed \u2014 check for tangled hair","fault.eufy.front_roller_brush_motor_electrical_fault":"Front roller brush motor electrical fault","fault.eufy.front_roller_brush_motor_not_responding":"Front roller brush motor not responding","fault.eufy.global_positioning_failed":"Global positioning failed","fault.eufy.gyroscope_fault":"Gyroscope fault","fault.eufy.hair_cutting_in_progress":"Hair cutting in progress","fault.eufy.hair_cutting_module_stuck":"Hair cutting module stuck","fault.eufy.infrared_link_to_the_base_station_failed":"Infrared link to the base station failed","fault.eufy.laser_blocked":"Laser blocked","fault.eufy.laser_cover_stuck":"Laser cover stuck","fault.eufy.laser_distance_sensor_fault":"Laser distance sensor fault","fault.eufy.laser_sensor_stuck":"Laser sensor stuck","fault.eufy.left_bumper_stuck":"Left bumper stuck","fault.eufy.left_mop_missing":"Left mop missing","fault.eufy.left_side_brush_fault":"Left side brush fault","fault.eufy.left_side_brush_jammed_check_for_tangled_hair":"Left side brush jammed \u2014 check for tangled hair","fault.eufy.left_side_brush_motor_electrical_fault":"Left side brush motor electrical fault","fault.eufy.left_side_brush_motor_not_responding":"Left side brush motor not responding","fault.eufy.left_suction_fan_electrical_fault":"Left suction fan electrical fault","fault.eufy.left_suction_fan_fault":"Left suction fan fault","fault.eufy.left_suction_fan_not_responding":"Left suction fan not responding","fault.eufy.left_suction_fan_not_spinning_correctly":"Left suction fan not spinning correctly \u2014 check for a blockage","fault.eufy.left_wheel_fault":"Left wheel fault","fault.eufy.left_wheel_jammed_check_for_tangled_hair_or_debris":"Left wheel jammed \u2014 check for tangled hair or debris","fault.eufy.left_wheel_motor_electrical_fault":"Left wheel motor electrical fault","fault.eufy.left_wheel_motor_not_responding":"Left wheel motor not responding","fault.eufy.lidar_cover_stuck":"Lidar cover stuck","fault.eufy.lidar_not_spinning_correctly_check_for_a_blockage":"Lidar not spinning correctly \u2014 check for a blockage","fault.eufy.lift_motor_stuck":"Lift motor stuck","fault.eufy.lost_connection_to_the_robot":"Lost connection to the robot","fault.eufy.lost_position_cleaning_ended_early":"Lost position \u2014 cleaning ended early","fault.eufy.lost_the_target_it_was_following":"Lost the target it was following","fault.eufy.low_battery_no_auto_empty":"Low battery (no auto empty)","fault.eufy.low_battery_no_hair_cutting":"Low battery (no hair cutting)","fault.eufy.low_battery_no_scheduled":"Low battery (no scheduled clean)","fault.eufy.low_battery_no_self":"Low battery (no self clean)","fault.eufy.mop_cloth_dislodged":"Mop cloth dislodged","fault.eufy.mop_lift_motor_electrical_fault":"Mop lift motor electrical fault","fault.eufy.mop_lift_motor_fault":"Mop lift motor fault","fault.eufy.mop_lift_motor_not_responding":"Mop lift motor not responding","fault.eufy.mop_rotation_motor_electrical_fault":"Mop rotation motor electrical fault","fault.eufy.mop_rotation_motor_fault":"Mop rotation motor fault","fault.eufy.mop_rotation_motor_not_responding":"Mop rotation motor not responding","fault.eufy.mop_water_spray_fault":"Mop water spray fault","fault.eufy.path_planning_failed":"Path planning failed","fault.eufy.poor_charging_contact":"Poor charging contact","fault.eufy.positioning_failed":"Positioning failed","fault.eufy.power_failure":"Power failure","fault.eufy.power_low_shutdown":"Power low shutdown","fault.eufy.radar_blocked":"Radar blocked","fault.eufy.radar_communication_error":"Radar communication error","fault.eufy.rear_roller_brush_jammed_check_for_tangled_hair":"Rear roller brush jammed \u2014 check for tangled hair","fault.eufy.rear_roller_brush_motor_electrical_fault":"Rear roller brush motor electrical fault","fault.eufy.rear_roller_brush_motor_not_responding":"Rear roller brush motor not responding","fault.eufy.right_bumper_stuck":"Right bumper stuck","fault.eufy.right_mop_missing":"Right mop missing","fault.eufy.right_side_brush_fault":"Right side brush fault","fault.eufy.right_side_brush_jammed_check_for_tangled_hair":"Right side brush jammed \u2014 check for tangled hair","fault.eufy.right_side_brush_motor_electrical_fault":"Right side brush motor electrical fault","fault.eufy.right_side_brush_motor_not_responding":"Right side brush motor not responding","fault.eufy.right_suction_fan_electrical_fault":"Right suction fan electrical fault","fault.eufy.right_suction_fan_fault":"Right suction fan fault","fault.eufy.right_suction_fan_not_responding":"Right suction fan not responding","fault.eufy.right_suction_fan_not_spinning_correctly":"Right suction fan not spinning correctly \u2014 check for a blockage","fault.eufy.right_wheel_fault":"Right wheel fault","fault.eufy.right_wheel_jammed_check_for_tangled_hair_or_debris":"Right wheel jammed \u2014 check for tangled hair or debris","fault.eufy.right_wheel_motor_electrical_fault":"Right wheel motor electrical fault","fault.eufy.right_wheel_motor_not_responding":"Right wheel motor not responding","fault.eufy.robot_is_trapped":"Robot is trapped","fault.eufy.robot_is_trapped_clear_the_obstacles_around":"Robot is trapped \u2014 clear the obstacles around it","fault.eufy.robot_low_water":"Robot low water","fault.eufy.robot_on_carpet":"Robot on carpet","fault.eufy.robot_picked_up":"Robot picked up","fault.eufy.robot_stuck":"Robot stuck","fault.eufy.robot_suspended":"Robot suspended","fault.eufy.robot_tilted":"Robot tilted","fault.eufy.robot_water_pump_electrical_fault":"Robot water pump electrical fault","fault.eufy.robot_water_pump_fault":"Robot water pump fault","fault.eufy.robot_water_pump_not_responding":"Robot water pump not responding","fault.eufy.roller_brush_fault":"Roller brush fault","fault.eufy.roller_brush_jammed_check_for_tangled_hair":"Roller brush jammed \u2014 check for tangled hair","fault.eufy.roller_brush_motor_electrical_fault":"Roller brush motor electrical fault","fault.eufy.roller_brush_motor_fault":"Roller brush motor fault","fault.eufy.roller_brush_motor_not_responding":"Roller brush motor not responding","fault.eufy.roller_brush_stuck":"Roller brush stuck","fault.eufy.rotation_motor_stuck":"Rotation motor stuck","fault.eufy.schedule_failed":"Schedule failed","fault.eufy.scheduled_clean_could_not_start":"Scheduled clean could not start","fault.eufy.sewage_tank_leak":"Sewage tank leak","fault.eufy.side_brush_fault":"Side brush fault","fault.eufy.side_brush_jammed_check_for_tangled_hair":"Side brush jammed \u2014 check for tangled hair","fault.eufy.side_brush_motor_electrical_fault":"Side brush motor electrical fault","fault.eufy.side_brush_motor_not_responding":"Side brush motor not responding","fault.eufy.side_brush_stuck":"Side brush stuck","fault.eufy.suction_fan_electrical_fault":"Suction fan electrical fault","fault.eufy.suction_fan_fault":"Suction fan fault","fault.eufy.suction_fan_not_responding":"Suction fan not responding","fault.eufy.suction_fan_not_spinning_correctly":"Suction fan not spinning correctly \u2014 check for a blockage","fault.eufy.suction_port_obstruction":"Suction port obstruction","fault.eufy.took_too_long_in_a_small_space":"Took too long in a small space","fault.eufy.ultrasonic_error_cleaning":"Ultrasonic error (cleaning)","fault.eufy.ultrasonic_error_idle":"Ultrasonic error (idle)","fault.eufy.ultrasonic_sensor_fault":"Ultrasonic sensor fault","fault.eufy.undocking_failed":"Undocking failed","fault.eufy.unreachable_target":"Unreachable target","fault.eufy.wall_sensor_blocked":"Wall sensor blocked","fault.eufy.wall_sensor_error":"Wall sensor error","fault.eufy.wall_sensor_fault":"Wall sensor fault","fault.eufy.water_tank_absent":"Water tank absent","fault.eufy.water_tank_empty":"Water tank empty","fault.eufy.water_tank_removed":"Water tank removed","fault.eufy.wheel_module_fault":"Wheel module fault","fault.eufy.wheel_overhanging":"Wheel overhanging","fault.eufy.wheel_stuck":"Wheel stuck","fault.eufy.wi_fi_error":"Wi-Fi error","fault.eufy.wi_fi_or_bluetooth_fault":"Wi-Fi or Bluetooth fault","fault.eufy.wipe_holder_motor_stuck":"Wipe holder motor stuck","fault.eufy.wiping_bracket_motor_stuck":"Wiping bracket motor stuck","fault.roborock.audio_error":"Audio error","fault.roborock.auto_empty_dock_voltage_error":"Auto-empty dock voltage error","fault.roborock.battery_error":"Battery error","fault.roborock.bumper_stuck":"Bumper stuck","fault.roborock.camera_error":"Camera error","fault.roborock.cannot_cross_carpet":"Cannot cross carpet","fault.roborock.charging_error":"Charging error","fault.roborock.check_clean_water_tank":"Check the clean water tank","fault.roborock.check_cleaning_carousel":"Check the cleaning carousel","fault.roborock.check_dirty_water_tank":"Check the dirty water tank","fault.roborock.clean_auto_empty_dock":"Clean the auto-empty dock","fault.roborock.clean_dock_water_filter":"Clean the dock water filter","fault.roborock.clean_water_tank_empty":"Clean water tank empty","fault.roborock.cleaning_carousel_error":"Cleaning carousel error","fault.roborock.cleaning_carousel_water_full":"Cleaning carousel water full","fault.roborock.cliff_sensor_error":"Cliff sensor error","fault.roborock.could_not_return_to_dock":"Could not return to dock","fault.roborock.dock_locator_error":"Dock locator error","fault.roborock.dock_not_powered":"Dock not connected to power","fault.roborock.dustbin_missing":"Dustbin missing","fault.roborock.fan_error":"Fan error","fault.roborock.filter_blocked":"Filter blocked","fault.roborock.filter_wet_or_blocked":"Filter is wet or blocked","fault.roborock.internal_error":"Internal error","fault.roborock.invisible_wall_detected":"Invisible wall detected","fault.roborock.lidar_blocked":"Lidar blocked","fault.roborock.low_battery":"Low battery","fault.roborock.main_brush_jammed":"Main brush jammed","fault.roborock.nogo_zone_detected":"No-go zone detected","fault.roborock.optical_flow_sensor_dirty":"Optical flow sensor dirty","fault.roborock.reinstall_water_filter":"Reinstall the water filter","fault.roborock.robot_on_carpet":"Robot on carpet","fault.roborock.robot_tilted":"Robot tilted","fault.roborock.robot_trapped":"Robot trapped","fault.roborock.side_brush_error":"Side brush error","fault.roborock.side_brush_jammed":"Side brush jammed","fault.roborock.strong_magnetic_field":"Strong magnetic field detected","fault.roborock.temperature_protection":"Temperature protection active","fault.roborock.vertical_bumper_pressed":"Vertical bumper pressed","fault.roborock.vibrarise_jammed":"VibraRise jammed","fault.roborock.wall_sensor_dirty":"Wall sensor dirty","fault.roborock.wash_roller_may_be_jammed":"Wash roller may be jammed","fault.roborock.wash_roller_not_lowered":"Wash roller not lowered properly","fault.roborock.water_carriage_dropped":"Water carriage dropped","fault.roborock.water_drainage_error":"Water drainage error","fault.roborock.water_supply_error":"Water supply error","fault.roborock.wheels_jammed":"Wheels jammed","fault.roborock.wheels_suspended":"Wheels suspended","fault.dreame.auto_key_trig":"Internal error","fault.dreame.battery_fault":"Battery error","fault.dreame.battery_low":"Low battery","fault.dreame.battery_percentage":"Battery level error","fault.dreame.bin_full":"The dust collection bag is full, or the air duct is blocked.","fault.dreame.bin_open":"The upper cover of auto-empty base is not closed, or the dust collection bag is not installed.","fault.dreame.blocked":"Cleanup route is blocked, returning to the dock.","fault.dreame.blocked_by_obstacle":"Robot blocked by obstacle.","fault.dreame.bmi055_acce":"Accelerometer error","fault.dreame.bmi055_gyro":"Gyro error","fault.dreame.box_full":"The filter not dry or blocked","fault.dreame.brush":"The main brush wrapped","fault.dreame.bumper":"Collision sensor is stuck","fault.dreame.bumper_repeat":"Collision sensor is stuck","fault.dreame.camera_fault":"Camera error","fault.dreame.camera_idle":"Internal error","fault.dreame.camera_occlusion":"Visual positioning sensor error","fault.dreame.carpet":"Please start the robot in non-carpet area.","fault.dreame.charge_fault":"Charging error","fault.dreame.charge_no_electric":"The charging dock is not powered on","fault.dreame.charger_get":"Cannot find base","fault.dreame.chassis_lift_malfunction":"Chassis lift malfunction.","fault.dreame.check_mop_install":"Please check if the mop is installed properly.","fault.dreame.clean_mop_pad":"The cleaning task is complete, please clean the mop pad washboard.","fault.dreame.clean_tank_level":"Check and fill the clean water tank.","fault.dreame.cliff":"Cliff sensor error","fault.dreame.dirty_tank_level":"The water level in the used water tank is too high.","fault.dreame.dirty_tank_not_installed":"The used water tank of robot is not installed.","fault.dreame.dirty_water_tank":"The dirty water tank is full or not installed.","fault.dreame.dirty_water_tank_blocked":"Dirty water tank blocked.","fault.dreame.dirty_water_tank_full":"Abnormal water level in the robot's used water tank.","fault.dreame.dirty_water_tank_pump":"Dirty water tank pump error.","fault.dreame.dock_error":"Dock Error.","fault.dreame.drainage_failed":"Abnormal water drainage from used water tank","fault.dreame.drainage_outlet_filter":"The wastewater outlet filter of robot is clogged.","fault.dreame.drop":"Wheels are suspended","fault.dreame.drop_repeat":"Wheels are suspended","fault.dreame.dust_bag_full":"Dust bag is full or vents are blocked.","fault.dreame.edge":"Edge sensor error","fault.dreame.edge_mop_detached":"Edge mop detached.","fault.dreame.edge_mop_stop_rotate":"Edge mop stopped rotating.","fault.dreame.fan":"The filter not dry or blocked","fault.dreame.fan_speed_error":"Fan speed sensor error","fault.dreame.filter_blocked":"The filter not dry or blocked","fault.dreame.flow_error":"Flow sensor error","fault.dreame.flow_shielding":"Optical sensor error","fault.dreame.fluffing_roller_error":"Fluffing Roller Error.","fault.dreame.forward_suffocate":"The robot is stuck, or cannot go forward","fault.dreame.gesture":"Robot is tilted","fault.dreame.heart":"Internal error","fault.dreame.infrared_fault":"Infrared error","fault.dreame.infrared_shielding":"Infrared shielding error","fault.dreame.internal_error":"Malfunction due to an internal error. Try to restart the robot.","fault.dreame.laser":"The 3D obstacle avoidance sensor is malfunctioning.","fault.dreame.lds_bumper":"Laser distance sensor bumper error","fault.dreame.lds_error":"Laser distance sensor error","fault.dreame.lds_failed_to_lift":"Failed to lift LDS module.","fault.dreame.left_magnet":"Left magnet sensor error","fault.dreame.left_wheel_motor":"The robot is stuck, or its left wheel may be blocked by foreign objects","fault.dreame.left_wheell_speed":"Left wheel may be blocked by foreign objects","fault.dreame.low_battery_turn_off":"Low battery. Robot will shut down soon.","fault.dreame.main_wheels_error":"Main wheels error.","fault.dreame.mop_cover_error":"Check for any debris near the roller mop and mop cover.","fault.dreame.mop_holder_error":"Mop holder quantity/placement error in the dock.","fault.dreame.mop_install_failed":"Mop pad installation failed.","fault.dreame.mop_not_detected":"Mop not detected.","fault.dreame.mop_not_installed":"Mop Not Installed.","fault.dreame.mop_pad":"The washboard is not installed properly.","fault.dreame.mop_pad_stop_rotate":"The mop pad has stopped rotating.","fault.dreame.mop_removed":"The mop pad comes off during the cleaning task.","fault.dreame.move":"Move sensor error","fault.dreame.no_box":"Dust bin not installed","fault.dreame.no_go_zone":"No-Go zone or virtual wall detected.","fault.dreame.no_mop_in_station":"Mop pad is not in the station.","fault.dreame.no_tank_box":"Water tank not installed","fault.dreame.onboard_dirty_water_tank_full":"Robot's used water box is full.","fault.dreame.onboard_water_tank_empty":"Low water level in robot's clean water box.","fault.dreame.optical_flow":"Optical flow sensor error","fault.dreame.p3v3":"Internal error","fault.dreame.remove_mop":"Mopping completed. Please remove and clean the mop in time.","fault.dreame.restricted":"Detected that the vacuum-mop is in a restricted area.","fault.dreame.retractable_leg_stuck":"Please check if the retractable legs are tangled.","fault.dreame.return_to_charge_failed":"Failed to return to charge.","fault.dreame.right_magnet":"Right magnet sensor error","fault.dreame.right_wheel_motor":"The robot is stuck, or its right wheel may be blocked by foreign objects","fault.dreame.right_wheell_speed":"Right wheel may be blocked by foreign objects","fault.dreame.robot_in_hidden_room":"Hidden area. Please move the robot to the appropriate area and retry.","fault.dreame.robot_stuck":"LDS cannot be raised here for positioning.","fault.dreame.robot_stuck_on_carpet":"Robot slips on the carpet","fault.dreame.robot_stuck_on_curtain":"Robot slips in the curtain area","fault.dreame.robot_stuck_on_low_lying_area":"Robot stuck in a low-clearance area.","fault.dreame.robot_stuck_on_obstacle":"Robot has detected obstacles on the path.","fault.dreame.robot_stuck_on_passage":"Robot stuck in the narrow passage.","fault.dreame.robot_stuck_on_pet":"Robot has detected people or pets on the path.","fault.dreame.robot_stuck_on_ramp":"Robot has detected Easy-to-Fall ramps on the path.","fault.dreame.robot_stuck_on_slippery_surface":"Robot is stuck due to slipping.","fault.dreame.robot_stuck_on_tables":"Robot stuck among the tables and chairs.","fault.dreame.robot_stuck_on_threshold":"Robot stuck at the step/threshold.","fault.dreame.robot_stuck_repeat":"Move robot to an open area and resume the task.","fault.dreame.robotic_arm_stopped":"Robotic arm stopped.","fault.dreame.roller_mop_error":"Check for any debris near the roller mop and mop cover.","fault.dreame.route":"Cleanup route is blocked.","fault.dreame.rtc":"RTC error","fault.dreame.self_test_failed":"Abnormal water discharge from the clean water tank of the upper and lower water modules.","fault.dreame.side_brush":"The side brush wrapped","fault.dreame.slippery_floor":"Slippery floor. Please try again later.","fault.dreame.station_disconnected":"Base station not powered on","fault.dreame.strong_magnet":"Strong magnetic field detected","fault.dreame.turn_suffocate":"The robot is stuck, or cannot turn","fault.dreame.ultrasonic":"The ultrasonic sensor is malfunctioning.","fault.dreame.unknown":"Unknown error code","fault.dreame.wash_failed":"Failed to wash dirty mop.","fault.dreame.washboard_level":"Water level in the washboard is too high.","fault.dreame.washboard_not_working":"Washboard stops working.","fault.dreame.water_box_empty":"Water tank is empty","fault.dreame.water_pump":"Water pump error","fault.dreame.water_tank":"The clean water tank is not installed.","fault.dreame.water_tank_dry":"Low water level in the clean water tank, please fill with water timely.","fault.dreame.wet_mop_pad":"The water level of the washboard is abnormal, please clean the washboard timely.","fault.dreame.xv7001":"Gyro error","faults.unknown_code":"Error {code}","faults.unknown":"Unknown error"};var Li=new Set(["zero","one","two","few","many","other"]),Kt=a=>a!=null&&typeof a=="object"&&!Array.isArray(a);function Oi(a){if(!Kt(a))return!1;let o=Object.keys(a);return o.length>0&&o.every(e=>Li.has(e))}function Aa(a){return typeof a=="string"||Oi(a)}function Di(a,o){if(Aa(a[o]))return{value:a[o],source:"explicit"};let e=o.split("."),t=e[e.length-1];for(let r=e.length-1;r>=1;r--){let n=a,i=!0;for(let s=0;s<r;s++)if(n=n&&n[e[s]],!Kt(n)){i=!1;break}if(i&&n&&Aa(n[t]))return{value:n[t],source:r===e.length-1?"explicit":"scoped"}}return Kt(a.commons)&&Aa(a.commons[t])?{value:a.commons[t],source:"commons"}:{value:void 0,source:"en"}}function Ta(a,o){let e={},t={explicit:[],scoped:[],commons:[],untranslated:[]},r=o&&typeof o=="object"?o:{};if(!Kt(a))return t.untranslated=Object.keys(r),{flat:e,coverage:t};for(let n of Object.keys(r)){let{value:i,source:s}=Di(a,n);if(s==="en"||i===void 0){t.untranslated.push(n);continue}e[n]=i,t[s].push(n)}return{flat:e,coverage:t}}function Eo(a,o){(o==null||o>a.length)&&(o=a.length);for(var e=0,t=Array(o);e<o;e++)t[e]=a[e];return t}function $i(a){if(Array.isArray(a))return a}function Ni(a,o){var e=a==null?null:typeof Symbol<"u"&&a[Symbol.iterator]||a["@@iterator"];if(e!=null){var t,r,n,i,s=[],c=!0,d=!1;try{if(n=(e=e.call(a)).next,o!==0)for(;!(c=(t=n.call(e)).done)&&(s.push(t.value),s.length!==o);c=!0);}catch(l){d=!0,r=l}finally{try{if(!c&&e.return!=null&&(i=e.return(),Object(i)!==i))return}finally{if(d)throw r}}return s}}function Fi(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function Pi(a,o){return $i(a)||Ni(a,o)||zi(a,o)||Fi()}function zi(a,o){if(a){if(typeof a=="string")return Eo(a,o);var e={}.toString.call(a).slice(8,-1);return e==="Object"&&a.constructor&&(e=a.constructor.name),e==="Map"||e==="Set"?Array.from(a):e==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(e)?Eo(a,o):void 0}}var zo=Object.entries,Ro=Object.setPrototypeOf,Bi=Object.isFrozen,ji=Object.getPrototypeOf,Vi=Object.getOwnPropertyDescriptor,ve=Object.freeze,be=Object.seal,mt=Object.create,Bo=typeof Reflect<"u"&&Reflect,Da=Bo.apply,$a=Bo.construct;ve||(ve=function(o){return o});be||(be=function(o){return o});Da||(Da=function(o,e){for(var t=arguments.length,r=new Array(t>2?t-2:0),n=2;n<t;n++)r[n-2]=arguments[n];return o.apply(e,r)});$a||($a=function(o){for(var e=arguments.length,t=new Array(e>1?e-1:0),r=1;r<e;r++)t[r-1]=arguments[r];return new o(...t)});var kt=ce(Array.prototype.forEach),Hi=ce(Array.prototype.lastIndexOf),Ao=ce(Array.prototype.pop),ut=ce(Array.prototype.push),Gi=ce(Array.prototype.splice),qe=Array.isArray,At=ce(String.prototype.toLowerCase),Ma=ce(String.prototype.toString),To=ce(String.prototype.match),Et=ce(String.prototype.replace),Mo=ce(String.prototype.indexOf),Ui=ce(String.prototype.trim),Wi=ce(Number.prototype.toString),qi=ce(Boolean.prototype.toString),Co=typeof BigInt>"u"?null:ce(BigInt.prototype.toString),Io=typeof Symbol>"u"?null:ce(Symbol.prototype.toString),pe=ce(Object.prototype.hasOwnProperty),Rt=ce(Object.prototype.toString),ge=ce(RegExp.prototype.test),Qe=Yi(TypeError);function ce(a){return function(o){o instanceof RegExp&&(o.lastIndex=0);for(var e=arguments.length,t=new Array(e>1?e-1:0),r=1;r<e;r++)t[r-1]=arguments[r];return Da(a,o,t)}}function Yi(a){return function(){for(var o=arguments.length,e=new Array(o),t=0;t<o;t++)e[t]=arguments[t];return $a(a,e)}}function q(a,o){let e=arguments.length>2&&arguments[2]!==void 0?arguments[2]:At;if(Ro&&Ro(a,null),!qe(o))return a;let t=o.length;for(;t--;){let r=o[t];if(typeof r=="string"){let n=e(r);n!==r&&(Bi(o)||(o[t]=n),r=n)}a[r]=!0}return a}function Ki(a){for(let o=0;o<a.length;o++)pe(a,o)||(a[o]=null);return a}function ke(a){let o=mt(null);for(let t of zo(a)){var e=Pi(t,2);let r=e[0],n=e[1];pe(a,r)&&(qe(n)?o[r]=Ki(n):n&&typeof n=="object"&&n.constructor===Object?o[r]=ke(n):o[r]=n)}return o}function Zi(a){switch(typeof a){case"string":return a;case"number":return Wi(a);case"boolean":return qi(a);case"bigint":return Co?Co(a):"0";case"symbol":return Io?Io(a):"Symbol()";case"undefined":return Rt(a);case"function":case"object":{if(a===null)return Rt(a);let o=a,e=Pe(o,"toString");if(typeof e=="function"){let t=e(o);return typeof t=="string"?t:Rt(t)}return Rt(a)}default:return Rt(a)}}function Pe(a,o){for(;a!==null;){let t=Vi(a,o);if(t){if(t.get)return ce(t.get);if(typeof t.value=="function")return ce(t.value)}a=ji(a)}function e(){return null}return e}function Xi(a){try{return ge(a,""),!0}catch{return!1}}var Lo=ve(["a","abbr","acronym","address","area","article","aside","audio","b","bdi","bdo","big","blink","blockquote","body","br","button","canvas","caption","center","cite","code","col","colgroup","content","data","datalist","dd","decorator","del","details","dfn","dialog","dir","div","dl","dt","element","em","fieldset","figcaption","figure","font","footer","form","h1","h2","h3","h4","h5","h6","head","header","hgroup","hr","html","i","img","input","ins","kbd","label","legend","li","main","map","mark","marquee","menu","menuitem","meter","nav","nobr","ol","optgroup","option","output","p","picture","pre","progress","q","rp","rt","ruby","s","samp","search","section","select","shadow","slot","small","source","spacer","span","strike","strong","style","sub","summary","sup","table","tbody","td","template","textarea","tfoot","th","thead","time","tr","track","tt","u","ul","var","video","wbr"]),Ca=ve(["svg","a","altglyph","altglyphdef","altglyphitem","animatecolor","animatemotion","animatetransform","circle","clippath","defs","desc","ellipse","enterkeyhint","exportparts","filter","font","g","glyph","glyphref","hkern","image","inputmode","line","lineargradient","marker","mask","metadata","mpath","part","path","pattern","polygon","polyline","radialgradient","rect","stop","style","switch","symbol","text","textpath","title","tref","tspan","view","vkern"]),Ia=ve(["feBlend","feColorMatrix","feComponentTransfer","feComposite","feConvolveMatrix","feDiffuseLighting","feDisplacementMap","feDistantLight","feDropShadow","feFlood","feFuncA","feFuncB","feFuncG","feFuncR","feGaussianBlur","feImage","feMerge","feMergeNode","feMorphology","feOffset","fePointLight","feSpecularLighting","feSpotLight","feTile","feTurbulence"]),Qi=ve(["animate","color-profile","cursor","discard","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","foreignobject","hatch","hatchpath","mesh","meshgradient","meshpatch","meshrow","missing-glyph","script","set","solidcolor","unknown","use"]),La=ve(["math","menclose","merror","mfenced","mfrac","mglyph","mi","mlabeledtr","mmultiscripts","mn","mo","mover","mpadded","mphantom","mroot","mrow","ms","mspace","msqrt","mstyle","msub","msup","msubsup","mtable","mtd","mtext","mtr","munder","munderover","mprescripts"]),Ji=ve(["maction","maligngroup","malignmark","mlongdiv","mscarries","mscarry","msgroup","mstack","msline","msrow","semantics","annotation","annotation-xml","mprescripts","none"]),Oo=ve(["#text"]),Do=ve(["accept","action","align","alt","autocapitalize","autocomplete","autopictureinpicture","autoplay","background","bgcolor","border","capture","cellpadding","cellspacing","checked","cite","class","clear","color","cols","colspan","command","commandfor","controls","controlslist","coords","crossorigin","datetime","decoding","default","dir","disabled","disablepictureinpicture","disableremoteplayback","download","draggable","enctype","enterkeyhint","exportparts","face","for","headers","height","hidden","high","href","hreflang","id","inert","inputmode","integrity","ismap","kind","label","lang","list","loading","loop","low","max","maxlength","media","method","min","minlength","multiple","muted","name","nonce","noshade","novalidate","nowrap","open","optimum","part","pattern","placeholder","playsinline","popover","popovertarget","popovertargetaction","poster","preload","pubdate","radiogroup","readonly","rel","required","rev","reversed","role","rows","rowspan","spellcheck","scope","selected","shape","size","sizes","slot","span","srclang","start","src","srcset","step","style","summary","tabindex","title","translate","type","usemap","valign","value","width","wrap","xmlns"]),Oa=ve(["accent-height","accumulate","additive","alignment-baseline","amplitude","ascent","attributename","attributetype","azimuth","basefrequency","baseline-shift","begin","bias","by","class","clip","clippathunits","clip-path","clip-rule","color","color-interpolation","color-interpolation-filters","color-profile","color-rendering","cx","cy","d","dx","dy","diffuseconstant","direction","display","divisor","dur","edgemode","elevation","end","exponent","fill","fill-opacity","fill-rule","filter","filterunits","flood-color","flood-opacity","font-family","font-size","font-size-adjust","font-stretch","font-style","font-variant","font-weight","fx","fy","g1","g2","glyph-name","glyphref","gradientunits","gradienttransform","height","href","id","image-rendering","in","in2","intercept","k","k1","k2","k3","k4","kerning","keypoints","keysplines","keytimes","lang","lengthadjust","letter-spacing","kernelmatrix","kernelunitlength","lighting-color","local","marker-end","marker-mid","marker-start","markerheight","markerunits","markerwidth","maskcontentunits","maskunits","max","mask","mask-type","media","method","mode","min","name","numoctaves","offset","operator","opacity","order","orient","orientation","origin","overflow","paint-order","path","pathlength","patterncontentunits","patterntransform","patternunits","points","preservealpha","preserveaspectratio","primitiveunits","r","rx","ry","radius","refx","refy","repeatcount","repeatdur","restart","result","rotate","scale","seed","shape-rendering","slope","specularconstant","specularexponent","spreadmethod","startoffset","stddeviation","stitchtiles","stop-color","stop-opacity","stroke-dasharray","stroke-dashoffset","stroke-linecap","stroke-linejoin","stroke-miterlimit","stroke-opacity","stroke","stroke-width","style","surfacescale","systemlanguage","tabindex","tablevalues","targetx","targety","transform","transform-origin","text-anchor","text-decoration","text-rendering","textlength","type","u1","u2","unicode","values","viewbox","visibility","version","vert-adv-y","vert-origin-x","vert-origin-y","width","word-spacing","wrap","writing-mode","xchannelselector","ychannelselector","x","x1","x2","xmlns","y","y1","y2","z","zoomandpan"]),$o=ve(["accent","accentunder","align","bevelled","close","columnalign","columnlines","columnspacing","columnspan","denomalign","depth","dir","display","displaystyle","encoding","fence","frame","height","href","id","largeop","length","linethickness","lquote","lspace","mathbackground","mathcolor","mathsize","mathvariant","maxsize","minsize","movablelimits","notation","numalign","open","rowalign","rowlines","rowspacing","rowspan","rspace","rquote","scriptlevel","scriptminsize","scriptsizemultiplier","selection","separator","separators","stretchy","subscriptshift","supscriptshift","symmetric","voffset","width","xmlns"]),Zt=ve(["xlink:href","xml:id","xlink:title","xml:space","xmlns:xlink"]),es=be(/{{[\w\W]*|^[\w\W]*}}/g),ts=be(/<%[\w\W]*|^[\w\W]*%>/g),as=be(/\${[\w\W]*/g),os=be(/^data-[\-\w.\u00B7-\uFFFF]+$/),rs=be(/^aria-[\-\w]+$/),No=be(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i),ns=be(/^(?:\w+script|data):/i),is=be(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g),ss=be(/^html$/i),cs=be(/^[a-z][.\w]*(-[.\w]+)+$/i),Fo=be(/<[/\w!]/g),ls=be(/<[/\w]/g),ds=be(/<\/no(script|embed|frames)/i),us=be(/\/>/i),Fe={element:1,attribute:2,text:3,cdataSection:4,entityReference:5,entityNode:6,processingInstruction:7,comment:8,document:9,documentType:10,documentFragment:11,notation:12},ms=function(){return typeof window>"u"?null:window},_s=function(o,e){if(typeof o!="object"||typeof o.createPolicy!="function")return null;let t=null,r="data-tt-policy-suffix";e&&e.hasAttribute(r)&&(t=e.getAttribute(r));let n="dompurify"+(t?"#"+t:"");try{return o.createPolicy(n,{createHTML(i){return i},createScriptURL(i){return i}})}catch{return console.warn("TrustedTypes policy "+n+" could not be created."),null}},Po=function(){return{afterSanitizeAttributes:[],afterSanitizeElements:[],afterSanitizeShadowDOM:[],beforeSanitizeAttributes:[],beforeSanitizeElements:[],beforeSanitizeShadowDOM:[],uponSanitizeAttribute:[],uponSanitizeElement:[],uponSanitizeShadowNode:[]}},We=function(o,e,t,r){return pe(o,e)&&qe(o[e])?q(r.base?ke(r.base):{},o[e],r.transform):t};function jo(){let a=arguments.length>0&&arguments[0]!==void 0?arguments[0]:ms(),o=R=>jo(R);if(o.version="3.4.11",o.removed=[],!a||!a.document||a.document.nodeType!==Fe.document||!a.Element)return o.isSupported=!1,o;let e=a.document,t=e,r=t.currentScript;a.DocumentFragment;let n=a.HTMLTemplateElement,i=a.Node,s=a.Element,c=a.NodeFilter,d=a.NamedNodeMap;d===void 0&&(a.NamedNodeMap||a.MozNamedAttrMap),a.HTMLFormElement;let l=a.DOMParser,m=a.trustedTypes,u=s.prototype,_=Pe(u,"cloneNode"),h=Pe(u,"remove"),f=Pe(u,"nextSibling"),v=Pe(u,"childNodes"),b=Pe(u,"parentNode"),y=Pe(u,"shadowRoot"),w=Pe(u,"attributes"),S=i&&i.prototype?Pe(i.prototype,"nodeType"):null,k=i&&i.prototype?Pe(i.prototype,"nodeName"):null;if(typeof n=="function"){let R=e.createElement("template");R.content&&R.content.ownerDocument&&(e=R.content.ownerDocument)}let x,M="",F,N=!1,I=0,G=function(){if(I>0)throw Qe('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.')},O=function(p){G(),I++;try{return x.createHTML(p)}finally{I--}},X=function(p){G(),I++;try{return x.createScriptURL(p)}finally{I--}},ne=function(){return N||(F=_s(m,r),N=!0),F},ae=e,T=ae.implementation,A=ae.createNodeIterator,C=ae.createDocumentFragment,U=ae.getElementsByTagName,V=t.importNode,D=Po();o.isSupported=typeof zo=="function"&&typeof b=="function"&&T&&T.createHTMLDocument!==void 0;let ee=es,le=ts,ie=as,me=os,he=rs,fe=ns,de=is,we=cs,Le=No,J=null,Ve=q({},[...Lo,...Ca,...Ia,...La,...Oo]),te=null,nt=q({},[...Do,...Oa,...$o,...Zt]),oe=Object.seal(mt(null,{tagNameCheck:{writable:!0,configurable:!1,enumerable:!0,value:null},attributeNameCheck:{writable:!0,configurable:!1,enumerable:!0,value:null},allowCustomizedBuiltInElements:{writable:!0,configurable:!1,enumerable:!0,value:!1}})),yt=null,to=null,He=Object.seal(mt(null,{tagCheck:{writable:!0,configurable:!1,enumerable:!0,value:null},attributeCheck:{writable:!0,configurable:!1,enumerable:!0,value:null}})),ao=!0,da=!0,oo=!1,ro=!0,Ge=!1,wt=!0,Ze=!1,ua=!1,ma=null,_a=null,pa=!1,it=!1,jt=!1,Vt=!1,no=!0,io=!1,so="user-content-",ha=!0,fa=!1,st={},$e=null,ga=q({},["annotation-xml","audio","colgroup","desc","foreignobject","head","iframe","math","mi","mn","mo","ms","mtext","noembed","noframes","noscript","plaintext","script","selectedcontent","style","svg","template","thead","title","video","xmp"]),co=null,lo=q({},["audio","video","img","source","image","track"]),va=null,uo=q({},["alt","class","for","id","label","name","pattern","placeholder","role","summary","title","value","style","xmlns"]),Ht="http://www.w3.org/1998/Math/MathML",Gt="http://www.w3.org/2000/svg",Ne="http://www.w3.org/1999/xhtml",ct=Ne,ba=!1,ya=null,fi=q({},[Ht,Gt,Ne],Ma),mo=ve(["mi","mo","mn","ms","mtext"]),wa=q({},mo),_o=ve(["annotation-xml"]),Sa=q({},_o),gi=q({},["title","style","font","a","script"]),St=null,vi=["application/xhtml+xml","text/html"],bi="text/html",re=null,lt=null,yi=e.createElement("form"),po=function(p){return p instanceof RegExp||p instanceof Function},xa=function(){let p=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};if(lt&&lt===p)return;(!p||typeof p!="object")&&(p={}),p=ke(p),St=vi.indexOf(p.PARSER_MEDIA_TYPE)===-1?bi:p.PARSER_MEDIA_TYPE,re=St==="application/xhtml+xml"?Ma:At,J=We(p,"ALLOWED_TAGS",Ve,{transform:re}),te=We(p,"ALLOWED_ATTR",nt,{transform:re}),ya=We(p,"ALLOWED_NAMESPACES",fi,{transform:Ma}),va=We(p,"ADD_URI_SAFE_ATTR",uo,{transform:re,base:uo}),co=We(p,"ADD_DATA_URI_TAGS",lo,{transform:re,base:lo}),$e=We(p,"FORBID_CONTENTS",ga,{transform:re}),yt=We(p,"FORBID_TAGS",ke({}),{transform:re}),to=We(p,"FORBID_ATTR",ke({}),{transform:re}),st=pe(p,"USE_PROFILES")?p.USE_PROFILES&&typeof p.USE_PROFILES=="object"?ke(p.USE_PROFILES):p.USE_PROFILES:!1,ao=p.ALLOW_ARIA_ATTR!==!1,da=p.ALLOW_DATA_ATTR!==!1,oo=p.ALLOW_UNKNOWN_PROTOCOLS||!1,ro=p.ALLOW_SELF_CLOSE_IN_ATTR!==!1,Ge=p.SAFE_FOR_TEMPLATES||!1,wt=p.SAFE_FOR_XML!==!1,Ze=p.WHOLE_DOCUMENT||!1,it=p.RETURN_DOM||!1,jt=p.RETURN_DOM_FRAGMENT||!1,Vt=p.RETURN_TRUSTED_TYPE||!1,pa=p.FORCE_BODY||!1,no=p.SANITIZE_DOM!==!1,io=p.SANITIZE_NAMED_PROPS||!1,ha=p.KEEP_CONTENT!==!1,fa=p.IN_PLACE||!1,Le=Xi(p.ALLOWED_URI_REGEXP)?p.ALLOWED_URI_REGEXP:No,ct=typeof p.NAMESPACE=="string"?p.NAMESPACE:Ne,wa=pe(p,"MATHML_TEXT_INTEGRATION_POINTS")&&p.MATHML_TEXT_INTEGRATION_POINTS&&typeof p.MATHML_TEXT_INTEGRATION_POINTS=="object"?ke(p.MATHML_TEXT_INTEGRATION_POINTS):q({},mo),Sa=pe(p,"HTML_INTEGRATION_POINTS")&&p.HTML_INTEGRATION_POINTS&&typeof p.HTML_INTEGRATION_POINTS=="object"?ke(p.HTML_INTEGRATION_POINTS):q({},_o);let g=pe(p,"CUSTOM_ELEMENT_HANDLING")&&p.CUSTOM_ELEMENT_HANDLING&&typeof p.CUSTOM_ELEMENT_HANDLING=="object"?ke(p.CUSTOM_ELEMENT_HANDLING):mt(null);if(oe=mt(null),pe(g,"tagNameCheck")&&po(g.tagNameCheck)&&(oe.tagNameCheck=g.tagNameCheck),pe(g,"attributeNameCheck")&&po(g.attributeNameCheck)&&(oe.attributeNameCheck=g.attributeNameCheck),pe(g,"allowCustomizedBuiltInElements")&&typeof g.allowCustomizedBuiltInElements=="boolean"&&(oe.allowCustomizedBuiltInElements=g.allowCustomizedBuiltInElements),be(oe),Ge&&(da=!1),jt&&(it=!0),st&&(J=q({},Oo),te=mt(null),st.html===!0&&(q(J,Lo),q(te,Do)),st.svg===!0&&(q(J,Ca),q(te,Oa),q(te,Zt)),st.svgFilters===!0&&(q(J,Ia),q(te,Oa),q(te,Zt)),st.mathMl===!0&&(q(J,La),q(te,$o),q(te,Zt))),He.tagCheck=null,He.attributeCheck=null,pe(p,"ADD_TAGS")&&(typeof p.ADD_TAGS=="function"?He.tagCheck=p.ADD_TAGS:qe(p.ADD_TAGS)&&(J===Ve&&(J=ke(J)),q(J,p.ADD_TAGS,re))),pe(p,"ADD_ATTR")&&(typeof p.ADD_ATTR=="function"?He.attributeCheck=p.ADD_ATTR:qe(p.ADD_ATTR)&&(te===nt&&(te=ke(te)),q(te,p.ADD_ATTR,re))),pe(p,"ADD_URI_SAFE_ATTR")&&qe(p.ADD_URI_SAFE_ATTR)&&q(va,p.ADD_URI_SAFE_ATTR,re),pe(p,"FORBID_CONTENTS")&&qe(p.FORBID_CONTENTS)&&($e===ga&&($e=ke($e)),q($e,p.FORBID_CONTENTS,re)),pe(p,"ADD_FORBID_CONTENTS")&&qe(p.ADD_FORBID_CONTENTS)&&($e===ga&&($e=ke($e)),q($e,p.ADD_FORBID_CONTENTS,re)),ha&&(J["#text"]=!0),Ze&&q(J,["html","head","body"]),J.table&&(q(J,["tbody"]),delete yt.tbody),p.TRUSTED_TYPES_POLICY){if(typeof p.TRUSTED_TYPES_POLICY.createHTML!="function")throw Qe('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');if(typeof p.TRUSTED_TYPES_POLICY.createScriptURL!="function")throw Qe('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');let E=x;x=p.TRUSTED_TYPES_POLICY;try{M=O("")}catch(L){throw x=E,L}}else p.TRUSTED_TYPES_POLICY===null?(x=void 0,M=""):(x===void 0&&(x=ne()),x&&typeof M=="string"&&(M=O("")));ve&&ve(p),lt=p},ho=q({},[...Ca,...Ia,...Qi]),fo=q({},[...La,...Ji]),wi=function(p,g,E){return g.namespaceURI===Ne?p==="svg":g.namespaceURI===Ht?p==="svg"&&(E==="annotation-xml"||wa[E]):!!ho[p]},Si=function(p,g,E){return g.namespaceURI===Ne?p==="math":g.namespaceURI===Gt?p==="math"&&Sa[E]:!!fo[p]},xi=function(p,g,E){return g.namespaceURI===Gt&&!Sa[E]||g.namespaceURI===Ht&&!wa[E]?!1:!fo[p]&&(gi[p]||!ho[p])},ki=function(p){let g=b(p);(!g||!g.tagName)&&(g={namespaceURI:ct,tagName:"template"});let E=At(p.tagName),L=At(g.tagName);return ya[p.namespaceURI]?p.namespaceURI===Gt?wi(E,g,L):p.namespaceURI===Ht?Si(E,g,L):p.namespaceURI===Ne?xi(E,g,L):!!(St==="application/xhtml+xml"&&ya[p.namespaceURI]):!1},Ue=function(p){ut(o.removed,{element:p});try{b(p).removeChild(p)}catch{if(h(p),!b(p))throw Qe("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place")}},go=function(p){let g=v(p);if(g){let L=[];kt(g,z=>{ut(L,z)}),kt(L,z=>{try{h(z)}catch{}})}let E=w(p);if(E)for(let L=E.length-1;L>=0;--L){let z=E[L],Y=z&&z.name;if(typeof Y=="string")try{p.removeAttribute(Y)}catch{}}},Xe=function(p,g){try{ut(o.removed,{attribute:g.getAttributeNode(p),from:g})}catch{ut(o.removed,{attribute:null,from:g})}if(g.removeAttribute(p),p==="is")if(it||jt)try{Ue(g)}catch{}else try{g.setAttribute(p,"")}catch{}},Ei=function(p){let g=w(p);if(g)for(let E=g.length-1;E>=0;--E){let L=g[E],z=L&&L.name;if(!(typeof z!="string"||te[re(z)]))try{p.removeAttribute(z)}catch{}}},Ri=function(p){let g=[p];for(;g.length>0;){let E=g.pop();(S?S(E):E.nodeType)===Fe.element&&Ei(E);let z=v(E);if(z)for(let Y=z.length-1;Y>=0;--Y)g.push(z[Y])}},vo=function(p){let g=null,E=null;if(pa)p="<remove></remove>"+p;else{let Y=To(p,/^[\r\n\t ]+/);E=Y&&Y[0]}St==="application/xhtml+xml"&&ct===Ne&&(p='<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>'+p+"</body></html>");let L=x?O(p):p;if(ct===Ne)try{g=new l().parseFromString(L,St)}catch{}if(!g||!g.documentElement){g=T.createDocument(ct,"template",null);try{g.documentElement.innerHTML=ba?M:L}catch{}}let z=g.body||g.documentElement;return p&&E&&z.insertBefore(e.createTextNode(E),z.childNodes[0]||null),ct===Ne?U.call(g,Ze?"html":"body")[0]:Ze?g.documentElement:z},bo=function(p){return A.call(p.ownerDocument||p,p,c.SHOW_ELEMENT|c.SHOW_COMMENT|c.SHOW_TEXT|c.SHOW_PROCESSING_INSTRUCTION|c.SHOW_CDATA_SECTION,null)},Ut=function(p){return p=Et(p,ee," "),p=Et(p,le," "),p=Et(p,ie," "),p},ka=function(p){var g;p.normalize();let E=A.call(p.ownerDocument||p,p,c.SHOW_TEXT|c.SHOW_COMMENT|c.SHOW_CDATA_SECTION|c.SHOW_PROCESSING_INSTRUCTION,null),L=E.nextNode();for(;L;)L.data=Ut(L.data),L=E.nextNode();let z=(g=p.querySelectorAll)===null||g===void 0?void 0:g.call(p,"template");z&&kt(z,Y=>{dt(Y.content)&&ka(Y.content)})},Wt=function(p){let g=k?k(p):null;return typeof g!="string"||re(g)!=="form"?!1:typeof p.nodeName!="string"||typeof p.textContent!="string"||typeof p.removeChild!="function"||p.attributes!==w(p)||typeof p.removeAttribute!="function"||typeof p.setAttribute!="function"||typeof p.namespaceURI!="string"||typeof p.insertBefore!="function"||typeof p.hasChildNodes!="function"||p.nodeType!==S(p)||p.childNodes!==v(p)},dt=function(p){if(!S||typeof p!="object"||p===null)return!1;try{return S(p)===Fe.documentFragment}catch{return!1}},xt=function(p){if(!S||typeof p!="object"||p===null)return!1;try{return typeof S(p)=="number"}catch{return!1}};function je(R,p,g){R.length!==0&&kt(R,E=>{E.call(o,p,g,lt)})}let Ai=function(p,g){return!!(wt&&p.hasChildNodes()&&!xt(p.firstElementChild)&&ge(Fo,p.textContent)&&ge(Fo,p.innerHTML)||wt&&p.namespaceURI===Ne&&g==="style"&&xt(p.firstElementChild)||p.nodeType===Fe.processingInstruction||wt&&p.nodeType===Fe.comment&&ge(ls,p.data))},Ti=function(p,g){if(!yt[g]&&So(g)&&(oe.tagNameCheck instanceof RegExp&&ge(oe.tagNameCheck,g)||oe.tagNameCheck instanceof Function&&oe.tagNameCheck(g)))return!1;if(ha&&!$e[g]){let E=b(p),L=v(p);if(L&&E){let z=L.length;for(let Y=z-1;Y>=0;--Y){let _e=fa?L[Y]:_(L[Y],!0);E.insertBefore(_e,f(p))}}}return Ue(p),!0},yo=function(p){if(je(D.beforeSanitizeElements,p,null),Wt(p))return Ue(p),!0;let g=re(k?k(p):p.nodeName);if(je(D.uponSanitizeElement,p,{tagName:g,allowedTags:J}),Ai(p,g))return Ue(p),!0;if(yt[g]||!(He.tagCheck instanceof Function&&He.tagCheck(g))&&!J[g])return Ti(p,g);if((S?S(p):p.nodeType)===Fe.element&&!ki(p)||(g==="noscript"||g==="noembed"||g==="noframes")&&ge(ds,p.innerHTML))return Ue(p),!0;if(Ge&&p.nodeType===Fe.text){let L=Ut(p.textContent);p.textContent!==L&&(ut(o.removed,{element:p.cloneNode()}),p.textContent=L)}return je(D.afterSanitizeElements,p,null),!1},wo=function(p,g,E){if(to[g]||no&&(g==="id"||g==="name")&&(E in e||E in yi))return!1;let L=te[g]||He.attributeCheck instanceof Function&&He.attributeCheck(g,p);if(!(da&&ge(me,g))){if(!(ao&&ge(he,g))){if(L){if(!va[g]){if(!ge(Le,Et(E,de,""))){if(!((g==="src"||g==="xlink:href"||g==="href")&&p!=="script"&&Mo(E,"data:")===0&&co[p])){if(!(oo&&!ge(fe,Et(E,de,"")))){if(E)return!1}}}}}else if(!(So(p)&&(oe.tagNameCheck instanceof RegExp&&ge(oe.tagNameCheck,p)||oe.tagNameCheck instanceof Function&&oe.tagNameCheck(p))&&(oe.attributeNameCheck instanceof RegExp&&ge(oe.attributeNameCheck,g)||oe.attributeNameCheck instanceof Function&&oe.attributeNameCheck(g,p))||g==="is"&&oe.allowCustomizedBuiltInElements&&(oe.tagNameCheck instanceof RegExp&&ge(oe.tagNameCheck,E)||oe.tagNameCheck instanceof Function&&oe.tagNameCheck(E))))return!1}}return!0},Mi=q({},["annotation-xml","color-profile","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","missing-glyph"]),So=function(p){return!Mi[At(p)]&&ge(we,p)},Ci=function(p,g,E,L){if(x&&typeof m=="object"&&typeof m.getAttributeType=="function"&&!E)switch(m.getAttributeType(p,g)){case"TrustedHTML":return O(L);case"TrustedScriptURL":return X(L)}return L},Ii=function(p,g,E,L){try{E?p.setAttributeNS(E,g,L):p.setAttribute(g,L),Wt(p)?Ue(p):Ao(o.removed)}catch{Xe(g,p)}},xo=function(p){je(D.beforeSanitizeAttributes,p,null);let g=p.attributes;if(!g||Wt(p))return;let E={attrName:"",attrValue:"",keepAttr:!0,allowedAttributes:te,forceKeepAttr:void 0},L=g.length,z=re(p.nodeName);for(;L--;){let Y=g[L],_e=Y.name,se=Y.namespaceURI,Ce=Y.value,Oe=re(_e),Ra=Ce,xe=_e==="value"?Ra:Ui(Ra);if(E.attrName=Oe,E.attrValue=xe,E.keepAttr=!0,E.forceKeepAttr=void 0,je(D.uponSanitizeAttribute,p,E),xe=E.attrValue,io&&(Oe==="id"||Oe==="name")&&Mo(xe,so)!==0&&(Xe(_e,p),xe=so+xe),wt&&ge(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i,xe)){Xe(_e,p);continue}if(Oe==="attributename"&&To(xe,"href")){Xe(_e,p);continue}if(!E.forceKeepAttr){if(!E.keepAttr){Xe(_e,p);continue}if(!ro&&ge(us,xe)){Xe(_e,p);continue}if(Ge&&(xe=Ut(xe)),!wo(z,Oe,xe)){Xe(_e,p);continue}xe=Ci(z,Oe,se,xe),xe!==Ra&&Ii(p,_e,se,xe)}}je(D.afterSanitizeAttributes,p,null)},qt=function(p){let g=null,E=bo(p);for(je(D.beforeSanitizeShadowDOM,p,null);g=E.nextNode();)if(je(D.uponSanitizeShadowNode,g,null),yo(g),xo(g),dt(g.content)&&qt(g.content),(S?S(g):g.nodeType)===Fe.element){let z=y(g);dt(z)&&(Ea(z),qt(z))}je(D.afterSanitizeShadowDOM,p,null)},Ea=function(p){let g=[{node:p,shadow:null}];for(;g.length>0;){let E=g.pop();if(E.shadow){qt(E.shadow);continue}let L=E.node,Y=(S?S(L):L.nodeType)===Fe.element,_e=v(L);if(_e)for(let se=_e.length-1;se>=0;--se)g.push({node:_e[se],shadow:null});if(Y){let se=k?k(L):null;if(typeof se=="string"&&re(se)==="template"){let Ce=L.content;dt(Ce)&&g.push({node:Ce,shadow:null})}}if(Y){let se=y(L);dt(se)&&g.push({node:null,shadow:se},{node:se,shadow:null})}}};return o.sanitize=function(R){let p=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},g=null,E=null,L=null,z=null;if(ba=!R,ba&&(R="<!-->"),typeof R!="string"&&!xt(R)&&(R=Zi(R),typeof R!="string"))throw Qe("dirty is not a string, aborting");if(!o.isSupported)return R;ua?(J=ma,te=_a):xa(p),(D.uponSanitizeElement.length>0||D.uponSanitizeAttribute.length>0)&&(J=ke(J)),D.uponSanitizeAttribute.length>0&&(te=ke(te)),o.removed=[];let Y=fa&&typeof R!="string"&&xt(R);if(Y){let Ce=k?k(R):R.nodeName;if(typeof Ce=="string"){let Oe=re(Ce);if(!J[Oe]||yt[Oe])throw Qe("root node is forbidden and cannot be sanitized in-place")}if(Wt(R))throw Qe("root node is clobbered and cannot be sanitized in-place");try{Ea(R)}catch(Oe){throw go(R),Oe}}else if(xt(R))g=vo("<!---->"),E=g.ownerDocument.importNode(R,!0),E.nodeType===Fe.element&&E.nodeName==="BODY"||E.nodeName==="HTML"?g=E:g.appendChild(E),Ea(E);else{if(!it&&!Ge&&!Ze&&R.indexOf("<")===-1)return x&&Vt?O(R):R;if(g=vo(R),!g)return it?null:Vt?M:""}g&&pa&&Ue(g.firstChild);let _e=bo(Y?R:g);try{for(;L=_e.nextNode();)yo(L),xo(L),dt(L.content)&&qt(L.content)}catch(Ce){throw Y&&go(R),Ce}if(Y)return kt(o.removed,Ce=>{Ce.element&&Ri(Ce.element)}),Ge&&ka(R),R;if(it){if(Ge&&ka(g),jt)for(z=C.call(g.ownerDocument);g.firstChild;)z.appendChild(g.firstChild);else z=g;return(te.shadowroot||te.shadowrootmode)&&(z=V.call(t,z,!0)),z}let se=Ze?g.outerHTML:g.innerHTML;return Ze&&J["!doctype"]&&g.ownerDocument&&g.ownerDocument.doctype&&g.ownerDocument.doctype.name&&ge(ss,g.ownerDocument.doctype.name)&&(se="<!DOCTYPE "+g.ownerDocument.doctype.name+`>
`+se),Ge&&(se=Ut(se)),x&&Vt?O(se):se},o.setConfig=function(){let R=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};xa(R),ua=!0,ma=J,_a=te},o.clearConfig=function(){lt=null,ua=!1,ma=null,_a=null,x=F,M=""},o.isValidAttribute=function(R,p,g){lt||xa({});let E=re(R),L=re(p);return wo(E,L,g)},o.addHook=function(R,p){typeof p=="function"&&pe(D,R)&&ut(D[R],p)},o.removeHook=function(R,p){if(pe(D,R)){if(p!==void 0){let g=Hi(D[R],p);return g===-1?void 0:Gi(D[R],g,1)[0]}return Ao(D[R])}},o.removeHooks=function(R){pe(D,R)&&(D[R]=[])},o.removeAllHooks=function(){D=Po()},o}var Vo=jo();var _t=Object.freeze({REJECT_MALFORMED:"REJECT_MALFORMED",QUARANTINE_HOSTILE:"QUARANTINE_HOSTILE",LOAD:"LOAD"}),Ho=Object.freeze(["strong","em","code","a"]),ps=new Set(["script","iframe","object","embed","link","meta","base","form"]),hs=new Set(["github.com","kingchddg901.github.io"]),fs={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"},Na=a=>String(a??"").replace(/[&<>"']/g,o=>fs[o]);function gs(a){let o=String(a??"").trim();if(/^\/\//.test(o))return"hostile";let e;try{e=new URL(o).protocol.replace(/:$/,"").toLowerCase()}catch{return"ok"}return e==="http"||e==="https"?"ok":"hostile"}function vs(a){try{let o=new URL(String(a??"").trim());return(o.protocol==="http:"||o.protocol==="https:")&&hs.has(o.hostname.toLowerCase())}catch{return!1}}function bs(a){let o=document.createElement("template");o.innerHTML=String(a??"");let e=null,t=r=>{for(let n of r.childNodes){if(e||n.nodeType!==1)continue;let i=n.tagName.toLowerCase();if(ps.has(i)){e={hostile:!0,predicate:"dangerous_tag",detail:i};return}for(let s of n.attributes){let c=s.name.toLowerCase();if(/^on/.test(c)){e={hostile:!0,predicate:"event_handler",detail:c};return}if((c==="href"||c==="src"||c==="xlink:href")&&gs(s.value)==="hostile"){e={hostile:!0,predicate:"dangerous_url_scheme",detail:`${c}=${String(s.value).trim().slice(0,40)}`};return}}if(t(n),e)return}};return t(o.content),e||{hostile:!1,predicate:null,detail:null}}function ys(a){let o=document.createElement("template");o.innerHTML=String(a??"");let e=t=>{let r="";for(let n of t.childNodes)if(n.nodeType===3)r+=Na(n.nodeValue);else if(n.nodeType===1){let i=n.tagName.toLowerCase();if(Ho.includes(i)){let s="";if(i==="a"){let c=n.getAttribute("href");c&&vs(c)&&(s=` href="${Na(c)}"`)}r+=`<${i}${s}>${e(n)}</${i}>`}else r+=Na(n.outerHTML)}return r};return e(o.content)}function ws(a){return Vo.sanitize(String(a??""),{ALLOWED_TAGS:[...Ho],ALLOWED_ATTR:["href"],ALLOW_UNKNOWN_PROTOCOLS:!1})}function Ss(a){return!!a&&typeof a=="object"&&!Array.isArray(a)}function xs(a,o){for(let e of Object.keys(a)){let t=a[e];if(typeof t=="string")o(t,e,r=>{a[e]=r});else if(t&&typeof t=="object"&&!Array.isArray(t))for(let r of Object.keys(t))typeof t[r]=="string"&&o(t[r],`${e}.${r}`,n=>{t[r]=n})}}function Go(a){if(!Ss(a))return{outcome:_t.REJECT_MALFORMED,catalog:null,report:{reason:"locale is not a plain object"}};let o=JSON.parse(JSON.stringify(a)),e=null,t=0;return xs(o,(r,n,i)=>{if(e)return;let s=bs(r);if(s.hostile){e={firstOffendingKey:n,predicate:s.predicate,detail:s.detail};return}let c=ws(ys(r));c!==r&&t++,i(c)}),e?{outcome:_t.QUARANTINE_HOSTILE,catalog:null,report:e}:{outcome:_t.LOAD,catalog:o,report:{scrubbed:t}}}var Je={en:ko},Uo={en:"stable",ru:"draft",de:"draft",fr:"draft",es:"draft",nl:"draft",it:"draft",pt:"draft",pl:"draft",cs:"draft",tr:"draft",id:"draft",ar:"draft",he:"draft",ja:"draft","zh-Hans":"draft","zh-Hant":"draft",ko:"draft"};var er=new Map;function ks(a){let o=String(a||""),e=er.get(o);return e&&e.status||Uo[o]||Uo[o.split("-")[0]]||"unknown"}function Es(a){let o=ks(a);return o==="draft"||o==="custom"}function Wo(a,o,e){if(a&&o&&typeof o=="object"){let t=String(a);Je[t]=o,e&&e.status&&er.set(t,{status:String(e.status)})}}var Rs={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function As(a){return String(a??"").replace(/[&<>"']/g,o=>Rs[o])}var qo=new Map;function Ts(a){let o=qo.get(a);if(o===void 0){try{o=new Intl.PluralRules(a)}catch{o=null}qo.set(a,o)}return o}function Yo(a,o,e){let t=Number(e&&e.count),r="other";if(Number.isFinite(t)){let n=Ts(a);r=n?n.select(t):t===1?"one":"other"}if(o[r]!=null)return o[r];if(o.other!=null)return o.other;if(o.one!=null)return o.one}function Xt(a,o,e,t){let r=Je.en||{},n=String(a||"en"),s=(Je[n]||Je[n.split("-")[0]]||r)[o];s==null&&(s=r[o]);let c;if(s==null?c=o:typeof s=="object"?(c=Yo(n,s,e),c==null&&typeof r[o]=="object"&&r[o]!==s&&(c=Yo(n,r[o],e)),c==null&&(c=o)):c=s,t&&t.raw||(c=As(c)),e){let d=Cs(n);c=c.replace(/\{(\w+)\}/g,(l,m)=>{if(!Object.prototype.hasOwnProperty.call(e,m))return l;let u=String(e[m]);return d?`\u2068${u}\u2069`:u})}return c}function Tt(a,o,e){if(e&&e!=="auto")return String(e);let t=o&&o.i18n&&o.i18n.locale;if(t&&t!=="auto")return String(t);let r=a&&a.locale&&a.locale.language||a&&a.language||"en";return Es(r)?"en":r}var Ms=new Set(["ar","he","iw","fa","ur","ps","sd","yi","dv","ckb"]);function Cs(a){if(!a)return!1;let o=String(a).toLowerCase().split(/[-_]/)[0];return Ms.has(o)}function Ko(a){let o=new Set,e=t=>{for(let r of String(t).matchAll(/\{(\w+)\}/g))o.add(r[1])};if(typeof a=="string")e(a);else if(a&&typeof a=="object")for(let t of Object.keys(a))typeof a[t]=="string"&&e(a[t]);return o}var Is=new Set(["__proto__","constructor","prototype"]);function Zo(a,o=Je.en){let e=[],t=[],r={};if(!a||typeof a!="object"||Array.isArray(a))return t.push("locale is not a plain object \u2014 ignored entirely"),{clean:r,warnings:e,errors:t};let n=o||{};for(let i of Object.keys(a)){if(Is.has(i)){t.push(`"${i}": unsafe key dropped`);continue}let s=a[i],c=typeof s=="string",d=s!=null&&typeof s=="object"&&!Array.isArray(s);if(!c&&!d){t.push(`"${i}": value must be a string or plural object \u2014 dropped`);continue}if(d){let l=Object.keys(s),m=l.find(u=>typeof s[u]!="string");if(l.length===0||m!==void 0){t.push(`"${i}": plural forms must each be a string \u2014 dropped`);continue}}if(!Object.prototype.hasOwnProperty.call(n,i))e.push(`"${i}": not in English base (extra key)`);else{let l=Ko(n[i]),m=Ko(s),u=[...l].filter(h=>!m.has(h)),_=[...m].filter(h=>!l.has(h));if(u.length){t.push(`"${i}": missing placeholder(s) {${u.join("}, {")}} \u2014 dropped`);continue}_.length&&e.push(`"${i}": extra placeholder(s) {${_.join("}, {")}}`)}r[i]=s}return{clean:r,warnings:e,errors:t}}var Xo=new Map;function Ls(a){let o=2166136261;for(let e=0;e<a.length;e++)o^=a.charCodeAt(e),o=Math.imul(o,16777619);return`${(o>>>0).toString(16)}:${a.length}`}async function Os(a,o,e={}){let t={ok:!1,lang:o,url:a,loaded:0,warnings:[],errors:[]},r=e.fetchImpl||(typeof fetch=="function"?fetch:null);if(!r)return t.errors.push("no fetch available"),t;let n=e.status==="custom"&&typeof document<"u";try{let i=await r(a,{credentials:"same-origin"});if(!i||!i.ok)return t.errors.push(`fetch failed (status ${i?i.status:"none"})`),t;if(n){let u=await i.text(),_=Ls(u);if(Xo.has(_))return t.errors.push("quarantined (unchanged hostile content) \u2014 skipped"),t;let h;try{h=JSON.parse(u)}catch{return t.errors.push("REJECT_MALFORMED: invalid JSON \u2014 skipped"),t}let{flat:f}=Ta(h,Je.en),{clean:v,warnings:b,errors:y}=Zo(f);t.warnings=b,t.errors=y;let w=Go(v);return w.outcome===_t.REJECT_MALFORMED?(t.errors.push("REJECT_MALFORMED: unusable shape \u2014 skipped"),t):w.outcome===_t.QUARANTINE_HOSTILE?(Xo.set(_,{hash:_,locale:o,...w.report,ts:Date.now()}),t.errors.push(`QUARANTINE_HOSTILE: ${w.report.predicate} at "${w.report.firstOffendingKey}" \u2014 whole file rejected`),t):(Wo(o,w.catalog,{status:"custom"}),t.loaded=Object.keys(w.catalog).length,t.ok=!0,t)}let s=await i.json(),{flat:c}=Ta(s,Je.en),{clean:d,warnings:l,errors:m}=Zo(c);t.warnings=l,t.errors=m,Wo(o,d,e.status?{status:e.status}:void 0),t.loaded=Object.keys(d).length,t.ok=!0}catch(i){t.errors.push(`load error: ${String(i&&i.message||i)}`)}return t}async function Qo(a="/eufy_vacuum/locales",o={}){let e={ok:!1,loaded:[],errors:[]},t=o.fetchImpl||(typeof fetch=="function"?fetch:null);if(!t)return e.errors.push("no fetch available"),e;let r=o.ver?`?v=${encodeURIComponent(o.ver)}`:"",n;try{let i=await t(`${a}/index.json${r}`,{credentials:"same-origin"});if(!i||!i.ok)return e.errors.push(`index fetch failed (status ${i?i.status:"none"})`),e;n=await i.json()}catch(i){return e.errors.push(`index load error: ${String(i&&i.message||i)}`),e}if(!Array.isArray(n))return e.errors.push("index is not an array"),e;for(let i of n){if(typeof i!="string"||!i.endsWith(".json")||i==="index.json")continue;let s=i.replace(/\.json$/,"");if(s==="en"){e.errors.push("en.json refused (the English base is not overridable via drop-in)");continue}let c=await Os(`${a}/${i}${r}`,s,o);c.ok?e.loaded.push(s):e.errors.push(`${i}: ${c.errors.join("; ")}`)}return e.ok=!0,e}var Jo=!1,Ds="477ba992ed";function Fa(a){if(Jo)return;Jo=!0;let o=e=>{e&&e.loaded&&e.loaded.length&&typeof a=="function"&&a()};Qo("/eufy_vacuum/frontend/locales",{ver:Ds}).then(o).then(()=>Qo("/eufy_vacuum/locales",{status:"custom"})).then(o)}function tr(a){a.escapeHtml=function(o){return String(o??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")},a.t=function(o,e){return Xt(this._i18nLanguage(),o,e)},a.tRaw=function(o,e){return Xt(this._i18nLanguage(),o,e,{raw:!0})},a._vocabBrand=function(){return(this._snapshot??this.card?._state?.dashboardSnapshot?.())?.adapter_id},a.tVocab=function(o,e,t){if(e==null||e==="")return this.escapeHtml(t??"");let r=String(e).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,""),n=this._vocabBrand();if(n){let s=this.t(`vocab.${n}.${o}.${r}`);if(s!==`vocab.${n}.${o}.${r}`)return s}let i=this.t(`vocab.${o}.${r}`);return i===`vocab.${o}.${r}`?this.escapeHtml(t??String(e)):i},a.tVocabRaw=function(o,e,t){if(e==null||e==="")return t??"";let r=String(e).toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,""),n=this._vocabBrand();if(n){let s=this.tRaw(`vocab.${n}.${o}.${r}`);if(s!==`vocab.${n}.${o}.${r}`)return s}let i=this.tRaw(`vocab.${o}.${r}`);return i===`vocab.${o}.${r}`?t??String(e):i},a._i18nLanguage=function(){let o=this.card||this;return Tt(o._hass,o._config,o._langOverride)},a.formatRelativeAgo=function(o){if(o==null||o==="")return null;let e=Date.parse(String(o));if(!Number.isFinite(e))return null;let t=Date.now()-e;if(t<0)return null;let r=t/6e4;if(r<1)return this.t("relative.just_now");if(r<60)return this.t("relative.minutes_ago",{count:Math.round(r)});let n=r/60;if(n<24)return this.t("relative.hours_ago",{count:Math.round(n)});let i=n/24;return i<1.5?this.t("relative.yesterday"):i<7?this.t("relative.days_ago",{count:Math.round(i)}):i<30?this.t("relative.weeks_ago",{count:Math.round(i/7)}):i<365?this.t("relative.months_ago",{count:Math.round(i/30)}):this.t("relative.years_ago",{count:Math.round(i/365)})},a.renderSelect=function(o,e,t,r,n=!1){let i=Array.isArray(t)?t:[];return`
      <label class="evcc-field">
        <span class="evcc-field-label">${this.escapeHtml(o)}</span>
        <select class="${this.escapeHtml(e)}" ${n?"disabled":""}>
          ${i.map(s=>{let c=typeof s=="object"?s.value:s,d=typeof s=="object"?s.label:s,l=String(c)===String(r)?"selected":"";return`<option value="${this.escapeHtml(String(c??""))}" ${l}>
                      ${this.escapeHtml(String(d??""))}
                    </option>`}).join("")}
        </select>
      </label>
    `},a.renderChipSelect=function(o,e,t,r,n=!1){let i=Array.isArray(t)?t:[];return`
      <div class="evcc-chip-select ${this.escapeHtml(e)}">
        ${o?`<div class="evcc-field-label">${this.escapeHtml(o)}</div>`:""}
        <div class="evcc-chips" role="listbox">
          ${i.map(s=>{let c=typeof s=="object"?s.value:s,d=typeof s=="object"?s.label:s;return`<button
                      type="button"
                      class="evcc-chip ${String(c)===String(r)?"active":""}"
                      data-value="${this.escapeHtml(String(c??""))}"
                      ${n?"disabled":""}
                    >${this.escapeHtml(String(d??""))}</button>`}).join("")}
        </div>
      </div>
    `},a.renderStatusBadge=function(o,e=""){return`
      <span class="evcc-status-badge ${this.escapeHtml(e)}">
        ${this.escapeHtml(o)}
      </span>
    `},a.formatTimestamp=function(o,e={},t=""){if(!o)return t;let r=new Date(o);if(Number.isNaN(r.getTime()))return t;let n=String(this._i18nLanguage?.()??"");try{return r.toLocaleString(n||[],e)}catch(i){if(!(i instanceof RangeError))throw i;return r.toLocaleString([],e)}}}var ar=["#00e5ff","#ff6b35","#a3e635","#e879f9","#fbbf24","#a78bfa","#fb7185","#34d399","#60a5fa","#f472b6","#4ade80","#f97316"],Ie=ar.length;function or(a){return(Math.trunc(Number(a)||0)%Ie+Ie)%Ie}function rr(a){return`--evcc-room-fill-${or(a)+1}`}function nr(a){return ar[or(a)]}function pt(a){if(typeof a!="string")return null;let o=a.trim().toLowerCase();return o?(o[0]!=="#"&&(o=`#${o}`),/^#[0-9a-f]{6}$/.test(o)?o:/^#[0-9a-f]{3}$/.test(o)?`#${o[1]}${o[1]}${o[2]}${o[2]}${o[3]}${o[3]}`:null):null}function Pa(a,o){let e=pt(o);return e||`var(${rr(a)}, ${nr(a)})`}function ir(a){let o=String(a??"").replace("#","").trim();if(/^[0-9a-fA-F]{6}$/.test(o)){let e=parseInt(o,16);return[e>>16&255,e>>8&255,e&255]}if(/^[0-9a-fA-F]{3}$/.test(o)){let e=parseInt(o.split("").map(t=>t+t).join(""),16);return[e>>16&255,e>>8&255,e&255]}return[128,128,128]}function za(a,o){let e=nr(a);try{if(o&&typeof getComputedStyle=="function"){let t=getComputedStyle(o).getPropertyValue(rr(a)).trim();t&&(e=t)}}catch{}return ir(e)}function sr(a){let o=pt(a);return o?ir(o):null}var $s=Object.freeze(["color","text","lengths","shadow","size","number","duration","motion","typography","easing"]),Ns=new Set($s);var Qt=Object.freeze({unit:{min:0,max:1,step:.01},blur:{min:0,max:32,step:.5},angle:{min:-180,max:180,step:1},signed:{min:-1,max:1,step:.01}});function Fs(a){return String(a||"").replace(/^--evcc-/,"").replace(/-/g," ").replace(/\b\w/g,o=>o.toUpperCase()).trim()}function Ps(a,o="color"){return function(t,r=null,n=o,i=null){let s=Ns.has(n)?n:o,c={key:t,label:r||Fs(t),group:a,type:s};return i&&typeof i=="object"&&(Number.isFinite(i.min)&&(c.min=i.min),Number.isFinite(i.max)&&(c.max=i.max),Number.isFinite(i.step)&&(c.step=i.step)),c}}function Q(a,o="color"){let e=Ps(a,o);e.color=(r,n=null)=>e(r,n,"color"),e.text=(r,n=null)=>e(r,n,"text"),e.lengths=(r,n=null)=>e(r,n,"lengths"),e.shadow=(r,n=null)=>e(r,n,"shadow"),e.size=(r,n=null)=>e(r,n,"size"),e.number=(r,n=null)=>e(r,n,"number"),e.duration=(r,n=null)=>e(r,n,"duration"),e.motion=(r,n=null)=>e(r,n,"motion"),e.typography=(r,n=null)=>e(r,n,"typography"),e.easing=(r,n=null)=>e(r,n,"easing");let t=r=>(n,i=null,s=null)=>e(n,i,"number",{...r,...s||{}});return e.unit=t(Qt.unit),e.blur=t(Qt.blur),e.angle=t(Qt.angle),e.signed=t(Qt.signed),e}var De=Q("App Shell & Typography","color"),ue=Q("Cards & Surfaces","color"),Ye=Q("Borders & Shadows","color"),K=Q("Chips","color"),Ae=Q("Room Cards","color"),W=Q("Map","color"),_l=Q("Floor Textures","number"),P=Q("Queue & Ordering","color"),Z=Q("Status, Confidence & Alerts","color"),j=Q("Learning & Metrics","color"),H=Q("Modals & Overlays","color"),ye=Q("Shared Foundations","size"),pl=Q("Animal Companion","color");var Jt="Animal Companion";function ja(a){let o=String(a||"").replace(/[^a-z0-9-]/gi,""),e=o.charAt(0).toUpperCase()+o.slice(1);return`${Jt} \u2014 ${e}`}var cr="Rainbow Bridge";function lr(a){let o=String(a||"").replace(/[^a-z0-9-]/gi,""),e=o.charAt(0).toUpperCase()+o.slice(1);return`${cr} \u2014 ${e}`}function dr(a,o=null,e=null){let t=String(a??"").trim(),r=t?t.replace(/[_-]+/g," ").replace(/\b\w/g,i=>i.toUpperCase()):"",n=String(o??"").trim()||r;return typeof e=="function"?e("animal",t,n):n}var Te=Q(Jt,"color"),zs=[Te.color("--evcc-animal-eye-good","Eye \u2014 Good (>50% battery)"),Te.color("--evcc-animal-eye-mid","Eye \u2014 Mid (25\u201350%)"),Te.color("--evcc-animal-eye-warn","Eye \u2014 Warn (15\u201325%)"),Te.color("--evcc-animal-eye-low","Eye \u2014 Low (\u226415%)"),Te.color("--evcc-animal-eye-charging","Eye \u2014 Charging (pulses)"),Te.color("--evcc-animal-fur","Fur (all animals)"),Te.color("--evcc-animal-fur-shadow","Fur Shadow (all)"),Te.color("--evcc-animal-fur-highlight","Fur Highlight (all)"),Te.color("--evcc-animal-eye","Eye Base (all)"),Te.color("--evcc-animal-pupil","Pupil (all)"),Te.color("--evcc-animal-nose","Nose (all)"),Te.color("--evcc-animal-whisker","Whisker (all)"),Te.color("--evcc-animal-ear-inner","Ear Inner (all)"),Te.color("--evcc-animal-white-tip","White Tip / Accent (all)")],Bs=[{suffix:"eye-good",label:"Eye \u2014 Good"},{suffix:"eye-mid",label:"Eye \u2014 Mid"},{suffix:"eye-warn",label:"Eye \u2014 Warn"},{suffix:"eye-low",label:"Eye \u2014 Low"},{suffix:"eye-charging",label:"Eye \u2014 Charging"},{suffix:"fur",label:"Fur"},{suffix:"fur-shadow",label:"Fur Shadow"},{suffix:"fur-highlight",label:"Fur Highlight"},{suffix:"eye",label:"Eye Base"},{suffix:"pupil",label:"Pupil"},{suffix:"nose",label:"Nose"},{suffix:"whisker",label:"Whisker"},{suffix:"ear-inner",label:"Ear Inner"},{suffix:"white-tip",label:"White Tip / Accent"}];function js(a){return a.startsWith("eye-")?"eye":a}function Vs(a){try{let o=typeof window<"u"&&window.AnimalSVG?.get?window.AnimalSVG.get(a):null,e=o&&o.colors;if(e&&typeof e=="object")return new Set(Object.keys(e).map(t=>t.replace(/^--animal-/,"")))}catch{}return null}function Ba(a){try{let o=typeof window<"u"&&window.AnimalSVG?.get?window.AnimalSVG.get(a):null;return!!(o&&o.memorial)}catch{return!1}}function Va(a){return Ba(a)?lr(a):ja(a)}function Hs(a){let o=String(a||"").replace(/[^a-z0-9-]/gi,"");if(!o)return[];let e=Va(a),t=Q(e,"color"),r=Vs(a);return Bs.filter(({suffix:n})=>r===null||r.has(js(n))).map(({suffix:n,label:i})=>t.color(`--evcc-animal-${o}-${n}`,i))}function ur(a){let o=Array.isArray(a)?a.filter(Boolean):[];return{parent:zs,perAnimal:o.map(e=>({group:Va(e),tokens:Hs(e)}))}}function mr(a){let o=Array.isArray(a)?a.filter(Boolean):[],e=o.filter(n=>!Ba(n)),t=o.filter(n=>Ba(n)),r=[Jt,...e.map(ja)];return t.length&&r.push(cr,...t.map(lr)),r}var B="/eufy_vacuum/textures",Gs="c88e216aa4",Ha=`?v=${Gs}`,Se={tile:{opacityDefault:1,layers:[{url:`${B}/tile/tile-mask.png`,role:"base",colorToken:"--evcc-floor-tile-base",colorDefault:"#D4AF37",opacityToken:"--evcc-floor-tile-face-opacity",opacityDefault:.87},{url:`${B}/tile/grout-mask.png`,role:"grout",colorToken:"--evcc-floor-tile-grout",colorDefault:"#121212",opacityToken:"--evcc-floor-tile-grout-opacity",opacityDefault:.95},{url:`${B}/tile/pure-tile-grout.png`,role:"accent",colorToken:"--evcc-floor-tile-accent",colorDefault:"#f0f0f5",opacityToken:"--evcc-floor-tile-line-opacity",opacityDefault:.39}],masks:[{url:`${B}/tile/tile-mask.png`},{url:`${B}/tile/grout-mask.png`},{url:`${B}/tile/pure-tile-grout.png`}],baseTexture:null},wood:{opacityDefault:.99,layers:[{url:`${B}/wood/wood-directional-depth-mask.png`,role:"base",colorToken:"--evcc-floor-wood-base",colorDefault:"#7A4010cf",opacityToken:"--evcc-floor-wood-depth-opacity",opacityDefault:.39},{url:`${B}/wood/wood-grain-mask.png`,role:"grain",colorToken:"--evcc-floor-wood-accent",colorDefault:"#3a2409",opacityToken:"--evcc-floor-wood-grain-opacity",opacityDefault:.76},{url:`${B}/wood/wood-seam-mask.png`,role:"accent",colorToken:"--evcc-floor-wood-accent",colorDefault:"#3a2409",opacityToken:"--evcc-floor-wood-seam-opacity",opacityDefault:.7}],masks:[{url:`${B}/wood/wood-grain-mask.png`},{url:`${B}/wood/wood-seam-mask.png`},{url:`${B}/wood/wood-directional-depth-mask.png`}],baseTexture:null},marble:{opacityDefault:.9,layers:[{url:`${B}/marble/marble-base-mask.png`,role:"base",colorToken:"--evcc-floor-marble-base",colorDefault:"#e9e8e8",opacityToken:"--evcc-floor-marble-base-opacity",opacityDefault:.97},{url:`${B}/marble/marble-micro-texture-mask.png`,role:"micro",colorToken:"--evcc-floor-marble-micro",colorDefault:"#080707",opacityToken:"--evcc-floor-marble-micro-opacity",opacityDefault:1},{url:`${B}/marble/marble-vein-major.png`,role:"vein-major",colorToken:"--evcc-floor-marble-accent",colorDefault:"#D4AF3773",opacityToken:"--evcc-floor-marble-vein-major-opacity-eff",opacityDefault:"clamp(0,calc(var(--evcc-floor-marble-vein-opacity,0.5) + var(--evcc-floor-marble-vein-major-opacity,0)),1)",blurToken:"--evcc-floor-marble-vein-major-blur-eff",blurDefault:"max(0px,calc(var(--evcc-floor-marble-vein-blur,0px) + var(--evcc-floor-marble-vein-major-blur,0px)))"},{url:`${B}/marble/marble-vein-minor.png`,role:"vein-minor",colorToken:"--evcc-floor-marble-vein-minor-color-eff",colorDefault:"oklch(from var(--evcc-floor-marble-accent,#D4AF3773) calc(l + var(--evcc-floor-marble-vein-minor-light,0.06)) calc(c * var(--evcc-floor-marble-vein-minor-chroma,0.65)) calc(h + var(--evcc-floor-marble-vein-minor-hue,6)) / alpha)",opacityToken:"--evcc-floor-marble-vein-minor-opacity-eff",opacityDefault:"clamp(0,calc(var(--evcc-floor-marble-vein-opacity,0.5) + var(--evcc-floor-marble-vein-minor-opacity,-0.12)),1)",blurToken:"--evcc-floor-marble-vein-minor-blur-eff",blurDefault:"max(0px,calc(var(--evcc-floor-marble-vein-blur,0px) + var(--evcc-floor-marble-vein-minor-blur,1.5px)))"}],masks:[{url:`${B}/marble/marble-vein-major.png`},{url:`${B}/marble/marble-vein-minor.png`},{url:`${B}/marble/marble-micro-texture-mask.png`},{url:`${B}/marble/marble-base-mask.png`}],baseTexture:null},concrete:{opacityDefault:1,layers:[{url:`${B}/concrete/concrete-broad-mask.png`,role:"base",colorToken:"--evcc-floor-concrete-base",colorDefault:"#eceaea",opacityToken:"--evcc-floor-concrete-broad-opacity",opacityDefault:1},{url:`${B}/concrete/concrete-micro-mask.png`,role:"accent",colorToken:"--evcc-floor-concrete-accent",colorDefault:"#121111",opacityToken:"--evcc-floor-concrete-micro-opacity",opacityDefault:.62}],masks:[{url:`${B}/concrete/concrete-micro-mask.png`},{url:`${B}/concrete/concrete-broad-mask.png`}],baseTexture:null},carpet_low:{opacityDefault:.9,layers:[{url:`${B}/carpet/carpet-low-base-mask.png`,role:"base",colorToken:"--evcc-floor-carpet-low-base",colorDefault:"#3f362e",opacityToken:"--evcc-floor-carpet-low-base-opacity",opacityDefault:1},{url:`${B}/carpet/carpet-low-detail-mask.png`,role:"accent",colorToken:"--evcc-floor-carpet-low-weave",colorDefault:"#7c6f60",opacityToken:"--evcc-floor-carpet-low-weave-opacity",opacityDefault:.55}],masks:[{url:`${B}/carpet/carpet-low-base-mask.png`},{url:`${B}/carpet/carpet-low-detail-mask.png`}],baseTexture:`${B}/carpet/carpet-low-base-mask.png`},carpet_high:{opacityDefault:.9,layers:[{url:`${B}/carpet/carpet-high-base-mask.png`,role:"base",colorToken:"--evcc-floor-carpet-high-base",colorDefault:"#2f2a26",opacityToken:"--evcc-floor-carpet-high-base-opacity",opacityDefault:1},{url:`${B}/carpet/carpet-high-detail-mask.png`,role:"accent",colorToken:"--evcc-floor-carpet-high-weave",colorDefault:"#5c5248",opacityToken:"--evcc-floor-carpet-high-weave-opacity",opacityDefault:.5}],masks:[{url:`${B}/carpet/carpet-high-base-mask.png`},{url:`${B}/carpet/carpet-high-detail-mask.png`}],baseTexture:`${B}/carpet/carpet-high-base-mask.png`},granite_light:{opacityDefault:1,layers:[{url:`${B}/granite/granite-base-mask.png`,role:"base",colorToken:"--evcc-floor-granite-light-base",colorDefault:"#9c9a96",opacityToken:"--evcc-floor-granite-light-base-opacity",opacityDefault:1},{url:`${B}/granite/granite-detail-mask.png`,role:"accent",colorToken:"--evcc-floor-granite-light-aggregate",colorDefault:"#46443f",opacityToken:"--evcc-floor-granite-light-aggregate-opacity",opacityDefault:.6}],masks:[{url:`${B}/granite/granite-base-mask.png`},{url:`${B}/granite/granite-detail-mask.png`}],baseTexture:`${B}/granite/granite-base-mask.png`},default:{opacityDefault:.85,layers:[],masks:[],baseTexture:null}};for(let a of Object.values(Se)){for(let o of a.layers)o.url&&(o.url+=Ha);for(let o of a.masks)o.url&&(o.url+=Ha);a.baseTexture&&(a.baseTexture+=Ha)}function ea(a){return!a||!a.userMaterial?!0:a.tileable===!0}function Mt(a){let o=Se[a];return o?o.baseTexture?o.baseTexture:o.layers.length?o.layers[0].url:o.masks.length?o.masks[0].url:null:null}function et(a){let o=String(a?.floor_material??a?.floorMaterial??"").trim();if(o&&o!=="default"&&Object.prototype.hasOwnProperty.call(Se,o))return o;let e=String(a?.floor_type??"").toLowerCase().trim(),t=String(a?.carpet_type??"").toLowerCase().trim();return e==="carpet"?t==="high_pile"||t==="high"?"carpet_high":"carpet_low":e==="carpet_low_pile"||e==="carpet_low"?"carpet_low":e==="carpet_high_pile"||e==="carpet_high"?"carpet_high":e==="hardwood"||e==="laminate"||e==="wood"?"wood":e==="tile"?"tile":e==="marble"?"marble":e==="concrete"?"concrete":e==="granite"||e==="granite_light"?"granite_light":"default"}function ht(a){let o=Number.isFinite(a)?a:0;return o=(o%360+540)%360-180,o=Math.round(o*10)/10,o>=180?o-360:o}function tt(a){let o={};if(!a||typeof a!="object"||Array.isArray(a))return o;let e=(t,r,n)=>Math.min(Math.max(t,r),n);for(let[t,r,n]of[["tx",-1,1],["ty",-1,1],["scale",.25,4]]){if(!(t in a))continue;let i=Number(a[t]);Number.isFinite(i)&&(o[t]=e(i,r,n))}return o}function _r(a,o,e){switch((Math.round(Number(e)||0)%360+360)%360){case 90:return[o,-a];case 180:return[-a,-o];case 270:return[-o,a];default:return[a,o]}}var Us=1200;function pr(a,o){let e=Math.max(Number(a)||0,Number(o)||0);return e>0?Math.max(1,Math.round(Us/e)||1):1}function Ws(a,o,e,t,r=0){if(!(e>0&&t>0))return 0;let n=Math.abs(Math.cos(r)),i=Math.abs(Math.sin(r));return Math.max((a*n+o*i)/e,(a*i+o*n)/t)}function hr(a){let{W:o,H:e,sw:t,sh:r}=a;if(!(o>0&&e>0&&t>0&&r>0))return null;let n=Number.isFinite(a.rad)?a.rad:0,i=a.rw>0?a.rw:o,s=a.rh>0?a.rh:e,c=Number.isFinite(a.scale)&&a.scale>0?a.scale:1,d=Number.isFinite(a.tx)?Math.min(Math.max(a.tx,-1),1):0,l=Number.isFinite(a.ty)?Math.min(Math.max(a.ty,-1),1):0,m=c*Ws(o,e,t,r,n),u=t*m,_=r*m,h=Math.abs(Math.cos(n)),f=Math.abs(Math.sin(n)),v=i*h+s*f,b=i*f+s*h,y=Math.abs(u-v)/2,w=Math.abs(_-b)/2;return{k:m,dw:u,dh:_,cx:(Number.isFinite(a.rx)?a.rx:0)+i/2,cy:(Number.isFinite(a.ry)?a.ry:0)+s/2,slackX:y,slackY:w,panX:d*y,panY:l*w}}function Ks(a){switch(a){case"cleaning":return"alert";case"returning":return"walking";case"paused":return"standing";case"error":return"warning";case"docked":case"idle":return"curled";default:return"curled"}}function fr(a){let o=0,e=0,t=0,r=a.length;for(let n=0,i=r-1;n<r;i=n++){let s=a[i][0]*a[n][1]-a[n][0]*a[i][1];o+=s,e+=(a[i][0]+a[n][0])*s,t+=(a[i][1]+a[n][1])*s}if(o*=.5,Math.abs(o)<1e-10){let n=a.reduce((s,c)=>s+c[0],0),i=a.reduce((s,c)=>s+c[1],0);return[n/r,i/r]}return[e/(6*o),t/(6*o)]}function gr(a){let o=a?.geometry;if(!Array.isArray(o)||o.length<3)return null;let e=[],t=[];for(let r of o){if(!Array.isArray(r)||r.length!==2)continue;let n=Number(r[0]),i=Number(r[1]);!Number.isFinite(n)||!Number.isFinite(i)||(e.push(n),t.push(i))}return e.length<3?null:[Math.min(...e),Math.min(...t),Math.max(...e),Math.max(...t)]}var Zs=[{key:"dark"},{key:"light"},{key:"default"}];function vr(a){a.renderMapRoomView=function(e){let{state:t,vacuumStatus:r}=e,n=t.mapSegmentsData(),i=t.mapImageUrl(),s=!!t.liveMapImageEntity?.(),c=!!(t.useVaRender?.()&&t.supportsVaRender?.()),d=t.isVaRenderActive?.()??!1;if(!d&&(!i||!n?.available&&!s)){let A=(t.segmentationMode?.()??"cv")==="custom",C=c?this.t("map.empty_rendering_title"):this.t("map.empty_no_image_title"),U=c?this.t("map.empty_rendering_hint"):s?this.t("map.empty_live_hint"):A?this.t("map.empty_custom_hint"):this.t("map.empty_upload_hint");return`
        <div class="evcc-map-view">
          <div class="evcc-map-unavailable">
            <p>${C}</p>
            <p class="evcc-map-unavailable-hint">${U}</p>
          </div>
        </div>
      `}let l=t.mapSegments(),m=t.selectedSegmentIds(),u=t.selectedSegments(),_=t.getRoomsForActiveMap?.()??[],h=l.map(A=>{let C=t.roomIdForSegment(A.segment_id),U=C!=null?_.find(V=>String(V.id)===String(C)):null;return typeof this._resolveSegmentFloorType=="function"?this._resolveSegmentFloorType(U):"default"}),f=t.mapZoom?.()??1,v=t.mapTranslateX?.()??0,b=t.mapTranslateY?.()??0,y=t.effectiveMapRotation?.()??0,w=t.canDrawZone?.()??!1,S=w&&(t.zoneDrawMode?.()??!1),k=S?t.zoneDrafts?.()??[]:[],x=k.length,M=t.zoneMax?.()??10,F=(t.canDrawHideArea?.()??!1)&&(t.hideDrawMode?.()??!1),N=t.overlaysAligned?.()??!1,I=(t.supportsGoto?.()??!1)&&N&&!(t.frameUngrounded?.()??!1),G=I&&(t.gotoMode?.()??!1),O=t.isFurnishedLayoutActive?.()??!1,X=O?t.furnishedRenderMode?.()??"live":"live",ne=O&&X!=="live"?` evcc-map-image--furnished-${X}`:"",ae=t.isMapStale?.()??!1,T=ae?this.formatRelativeAgo?.(t.mapStaleSince?.())??null:null;return`
      <div class="evcc-map-view">
        <div class="evcc-map-container${S?" evcc-map-container--zone":""}${F?" evcc-map-container--hide":""}${G?" evcc-map-container--goto":""}${ae?" evcc-map-container--stale":""}">
          ${T?`
            <div class="evcc-map-stale-badge" title="${this.escapeHtml(this.t("map.stale_badge_title"))}">
              ${this.escapeHtml(this.t("map.stale_last_seen",{value:T}))}
            </div>
          `:""}

          <div class="evcc-map-layers" style="transform:translate(${v}px,${b}px) scale(${f});transform-origin:0 0">
            <!-- Rotation turns this whole content layer (image + polygons + labels
                 + mascot) together so overlays stay aligned at any 90\xB0 step; zoom/pan
                 stays on .evcc-map-layers above. --evcc-map-rotation lets labels +
                 mascot counter-rotate upright (see styles/map.js). -->
            <div class="evcc-map-content-rotator" style="transform:rotate(${y}deg);--evcc-map-rotation:${y}deg">
            ${d?`<canvas class="evcc-map-image evcc-map-render-canvas" data-render-version="${this.escapeHtml(String(t.mapRenderVersion?.()??""))}"></canvas>`:i?`<img class="evcc-map-image${ne}" src="${this.escapeHtml(i)}" alt="${this.t("map.floor_plan_alt")}" draggable="false">`:""}
            ${O&&X!=="live"?this._renderFurnishedArt(t,!1):""}
            ${this._renderSelectionScrim(t)}
            <svg
              class="evcc-map-svg"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              ${typeof this._buildFloorTextureDefs=="function"?this._buildFloorTextureDefs(h):""}
              ${l.map((A,C)=>{let U=t.roomIdForSegment(A.segment_id),V=U!=null?_.find(le=>String(le.id)===String(U)):null,D=V?.name??A.name??A.label??this.t("map.segment_fallback",{id:A.segment_id}),ee=V?this.t("map.segment_hint_configurable"):this.t("map.segment_hint_queue");return this._renderMapSegmentPolygon(A,m,C,D,ee,V?.color)}).join("")}
              ${typeof this._renderFloorTexturePolygon=="function"?l.map((A,C)=>{let U=t.roomIdForSegment(A.segment_id),V=U!=null?_.find(D=>String(D.id)===String(U)):null;return V&&pt(V.color)?"":this._renderFloorTexturePolygon(A,h[C])}).join(""):""}
              ${N?this._renderDeviceOverlaySvg(t):""}
            </svg>
            ${this._renderMapAnimal(t,r)}
            ${t.mapRoomLabelsEnabled?.()??!0?l.map(A=>{let C=A.polygon_pct;if(!Array.isArray(C)||C.length<3)return"";let[U,V]=fr(C),D=Math.min(Math.max(U,5),95),ee=Math.min(Math.max(V,6),94),le=t.roomIdForSegment(A.segment_id),me=(le!=null?_.find(Ve=>String(Ve.id)===String(le)):null)?.name??A.name??A.label??null;if(!me)return"";let he=u.findIndex(Ve=>String(Ve.segment_id)===String(A.segment_id)),fe=he>=0,de=le!=null?String(le):`seg:${A.segment_id}`,we=t.roomNameAnchor?.(de),Le=we?Math.min(Math.max(we.x,0),100):D,J=we?Math.min(Math.max(we.y,0),100):ee;return`<div class="evcc-map-label evcc-map-label--draggable${fe?" evcc-map-label--selected":""}" data-action="room-name-drag" data-room="${this.escapeHtml(de)}" data-segment="${this.escapeHtml(String(A.segment_id))}" data-cx="${D}" data-cy="${ee}" style="left:${Le}%;top:${J}%">
                ${fe?`<span class="evcc-map-label-order">${he+1}</span>`:""}
                <span class="evcc-map-label-name">${this.escapeHtml(me)}</span>
              </div>`}).join(""):""}
            ${l.length===0&&(t.mapRoomLabelsEnabled?.()??!0)?this._renderDeviceRoomLabels(t):""}
            ${N?this._renderDeviceOverlayHtml(t):""}
            ${this._renderRoomSelection(t)}
            ${this._renderHiddenRegions(t,F)}
            </div>
            ${S?`
              ${k.map((A,C)=>`<div class="evcc-zone-rect" style="left:${Math.min(A.x,A.x+A.w)}%;top:${Math.min(A.y,A.y+A.h)}%;width:${Math.abs(A.w)}%;height:${Math.abs(A.h)}%"><span class="evcc-zone-rect-num">${C+1}</span></div>`).join("")}
              <div class="evcc-zone-draft" style="display:none"></div>`:""}
            ${F?'<div class="evcc-hide-draft" style="display:none"></div>':""}

          </div>

          <div class="evcc-map-tooltip" aria-hidden="true"></div>


          <!-- Zoom controls. Absolute-positioned over the map. CSS-styled
               as a small floating toolbar; see styles/map.js -->
          <div class="evcc-map-zoom-toolbar" aria-label="${this.t("map.zoom_controls_aria")}">
            <button class="evcc-map-zoom-btn" data-action="map-zoom-out"
                    title="${this.t("map.zoom_out")}" aria-label="${this.t("map.zoom_out")}">\u2212</button>
            <button class="evcc-map-zoom-btn" data-action="map-zoom-fit"
                    title="${this.t("map.zoom_fit")}" aria-label="${this.t("map.zoom_fit_aria")}">\u2922</button>
            <button class="evcc-map-zoom-btn" data-action="map-zoom-in"
                    title="${this.t("map.zoom_in")}" aria-label="${this.t("map.zoom_in")}">+</button>
            ${s||d?`
            <button class="evcc-map-zoom-btn" data-action="map-rotate"
                    title="${this.t("map.rotate")}" aria-label="${this.t("map.rotate_aria")}">\u21BB</button>`:""}
            ${(t.supportsVaRender?.()??!1)&&!(t.embeddedInCard?.()??!1)?`
            <button class="evcc-map-zoom-btn${t.useVaRender?.()??!1?" evcc-map-zoom-btn--on":""}"
                    data-action="toggle-va-render"
                    title="${this.t("map.toggle_va_render")}" aria-label="${this.t("map.toggle_va_render")}">\u25A6</button>`:""}
            ${d&&!(t.embeddedInCard?.()??!1)?`
            <button class="evcc-map-zoom-btn${t.useFloorTexture?.()??!1?" evcc-map-zoom-btn--on":""}"
                    data-action="toggle-floor-texture"
                    title="${this.t("map.toggle_floor_texture")}" aria-label="${this.t("map.toggle_floor_texture")}">\u25A8</button>`:""}
            ${w?`
            <button class="evcc-map-zoom-btn${S?" evcc-map-zoom-btn--on":""}"
                    data-action="toggle-zone-draw"
                    title="${this.t("map.draw_zone")}" aria-label="${this.t("map.draw_zone")}">\u25A2</button>`:""}
            ${I?`
            <button class="evcc-map-zoom-btn${G?" evcc-map-zoom-btn--on":""}"
                    data-action="toggle-goto"
                    title="${this.t("map.goto_point")}" aria-label="${this.t("map.goto_point")}">\u2316</button>`:""}
            ${t.embeddedInCard?.()??!1?this._renderMapSwitch(t):""}
            <span class="evcc-map-zoom-readout"
                  aria-label="${this.t("map.zoom_level_aria")}">${Math.round(f*100)}${this.t("metrics.unit_percent")}</span>
          </div>

          ${G?`<div class="evcc-goto-hint">${this.escapeHtml(this.t("map.goto_hint"))}</div>`:""}

          ${this._renderMapFrameGateBanner(t)}

        </div>

      </div>
    `},a._renderMapSwitch=function(e){let t=e.mapSwitcher?.(),r=Array.isArray(t?.options)?t.options:[];if(!t||!t.available||r.length<2)return"";let n=e.mapSwitchPending?.(),i=n||t.current;return`
      <select class="evcc-map-switch-select" data-action="map-switch-select"
              title="${this.t("map.switch_map")}" aria-label="${this.t("map.switch_map")}"${n?" disabled":""}>
        ${r.map(s=>`<option value="${this.escapeHtml(s)}"${s===i?" selected":""}>${this.escapeHtml(s)}</option>`).join("")}
      </select>`},a._renderMapFrameGateBanner=function(e){return e.zoneDrawSuppressedBySwitch?.()??!1?`
      <div class="evcc-map-frame-gate" role="status">
        <span class="evcc-map-frame-gate-msg">${this.t("map.frame_gate_notice")}</span>
        <button class="evcc-map-frame-gate-override" data-action="map-frame-ack"
                title="${this.t("map.frame_gate_override_hint")}">${this.t("map.frame_gate_override")}</button>
      </div>`:""},a._overlayTransform=function(e){let t=e.mapImageSize?.(),r=100,n=100,i=0,s=0;if(Array.isArray(t)&&t.length===2&&t[0]>0&&t[1]>0){let c=Number(t[0]),d=Number(t[1]);r=c>=d?100:100*c/d,n=d>=c?100:100*d/c,i=(100-r)/2,s=(100-n)/2}return{sx:r,sy:n,tx:c=>i+Number(c)*r,ty:c=>s+Number(c)*n}},a._renderFurnishedArt=function(e,t){let r=e.furnishedHomeArtUrl?.();if(!r)return"";let n=t?e.furnishedArtTransform?.()??{tx:0,ty:0,scale:1,rotation:0}:e.furnishedHomeArtTransform?.()??null,i=Number(n?.tx??0),s=Number(n?.ty??0),c=Number(n?.scale??1)||1,d=Number(n?.rotation??0),l=`translate(${i.toFixed(3)}%, ${s.toFixed(3)}%) rotate(${d}deg) scale(${c})`,m=t&&e.composeSelectedId?.()!=null,u="evcc-map-art"+(t?" evcc-map-art--editable":"")+(m?" evcc-map-art--passthrough":""),_=t&&!m?' data-action="furnished-art-drag"':"";return`<img class="${u}" src="${this.escapeHtml(r)}" alt="${this.t("map.furnished_art_alt")}" draggable="false" style="transform:${l}"${_}>`},a._renderDeviceOverlaySvg=function(e){let t=e.mapOverlayData?.()??e.mapStateSource?.();if(!t||!t.present)return"";let r=_=>e.isOverlayVisible?.(_)??!1,{tx:n,ty:i,sx:s,sy:c}=this._overlayTransform(e),d=_=>_.toFixed(2),l=_=>_.map(h=>`${d(n(h[0]))},${d(i(h[1]))}`).join(" "),m=(_,h,f,v,b)=>{let y=n(Math.min(h,v)),w=i(Math.min(f,b));return`<rect class="${_}" x="${d(y)}" y="${d(w)}" width="${d(Math.abs(v-h)*s)}" height="${d(Math.abs(b-f)*c)}" />`},u="";if(r("current_room")&&t.current_room!=null){let _=(t.rooms||[]).find(h=>h.number===t.current_room);_&&Array.isArray(_.bbox)&&_.bbox.length===4&&(u+=m("evcc-map-ov-current",_.bbox[0],_.bbox[1],_.bbox[2],_.bbox[3]))}if(r("no_go"))for(let _ of t.no_go||[])Array.isArray(_)&&_.length>=3&&(u+=`<polygon class="evcc-map-ov-nogo" points="${l(_)}" />`);if(r("no_mop"))for(let _ of t.no_mop||[])Array.isArray(_)&&_.length>=3&&(u+=`<polygon class="evcc-map-ov-nomop" points="${l(_)}" />`);if(r("zones"))for(let _ of t.zones||[])Array.isArray(_)&&_.length===4&&(u+=m("evcc-map-ov-zone",_[0],_[1],_[2],_[3]));if(r("walls"))for(let _ of t.walls||[])Array.isArray(_)&&_.length===2&&Array.isArray(_[0])&&Array.isArray(_[1])&&(u+=`<line class="evcc-map-ov-wall" x1="${d(n(_[0][0]))}" y1="${d(i(_[0][1]))}" x2="${d(n(_[1][0]))}" y2="${d(i(_[1][1]))}" />`);r("path")&&Array.isArray(t.path)&&t.path.length>=2&&(u+=`<polyline class="evcc-map-ov-path" points="${l(t.path)}" />`);for(let _ of e.savedZones?.()??[]){if(!(e.isSavedZoneSelected?.(_.id)??!1))continue;let h=gr(_);h&&(u+=m("evcc-map-ov-savedzone evcc-map-ov-savedzone--selected",h[0],h[1],h[2],h[3]))}return u},a._renderDeviceOverlayHtml=function(e){let t=e.mapOverlayData?.()??e.mapStateSource?.();if(!t||!t.present)return"";let r=l=>e.isOverlayVisible?.(l)??!1,{tx:n,ty:i}=this._overlayTransform(e),s=l=>l.toFixed(2),c="",d=(e.mapAnimalFollowsRobot?.()??!1)&&(e.mapAnimalEnabled?.()??!0);if(r("robot")&&!d&&Array.isArray(t.robot_anchor)&&t.robot_anchor.length===2){let[l,m]=t.robot_anchor,u=Number(t.robot_heading??0);c+=`<div class="evcc-map-ov-robot" style="left:${s(n(l))}%;top:${s(i(m))}%"><span class="evcc-map-ov-robot-arrow" style="transform:rotate(${u}deg)"></span></div>`}if(r("dock")&&Array.isArray(t.dock_anchor)&&t.dock_anchor.length===2){let[l,m]=t.dock_anchor;c+=`<div class="evcc-map-ov-dock" style="left:${s(n(l))}%;top:${s(i(m))}%" title="${this.t("map.dock")}"></div>`}if(r("obstacles"))for(let l of t.obstacles||[]){if(!l||!Array.isArray(l.pos)||l.pos.length!==2)continue;let m=l.has_photo?" evcc-map-ov-obstacle--photo":"";c+=`<div class="evcc-map-ov-obstacle${m}" style="left:${s(n(l.pos[0]))}%;top:${s(i(l.pos[1]))}%" title="${l.type!=null?this.escapeHtml(this.tVocabRaw("obstacle_type",l.type,String(l.type))):this.t("map.obstacle")}"></div>`}if(r("room_area"))for(let l of t.rooms||[]){if(l.area_m2==null||!Array.isArray(l.bbox)||l.bbox.length!==4)continue;let[m,u,_,h]=l.bbox,f=e.areaLabelAnchor?.(l.number),v=f?Number(f.pct_x):n((m+_)/2),b=f?Number(f.pct_y):i((u+h)/2),y=n((m+_)/2),w=i((u+h)/2);c+=`<div class="evcc-map-ov-area" data-action="area-label-drag" data-room="${this.escapeHtml(String(l.number))}" data-cx="${s(y)}" data-cy="${s(w)}" style="left:${s(v)}%;top:${s(b)}%">${this.t("saved_zones.area_m2",{area:this.escapeHtml(String(l.area_m2))})}</div>`}for(let l of e.savedZones?.()??[]){if(!(e.isSavedZoneSelected?.(l.id)??!1))continue;let m=gr(l);if(!m)continue;let u=(m[0]+m[2])/2,_=(m[1]+m[3])/2,h=l.area_m2!=null?` \xB7 ${this.t("saved_zones.area_m2",{area:this.escapeHtml((Number(l.area_m2)||0).toFixed(1))})}`:"";c+=`<div class="evcc-map-ov-savedzone-label evcc-map-ov-savedzone-label--selected" style="left:${s(n(u))}%;top:${s(i(_))}%">${this.escapeHtml(l.name)}${h}</div>`}return c},a._renderDeviceRoomLabels=function(e){let t=e.mapOverlayData?.()??e.mapStateSource?.();if(!t||!t.present||!Array.isArray(t.rooms))return"";let{tx:r,ty:n}=this._overlayTransform(e),i=e.getRoomsForActiveMap?.()??[],s=this._selectedRoomOrder(e);return t.rooms.map(c=>{if(!Array.isArray(c.bbox)||c.bbox.length!==4)return"";let l=i.find(b=>String(b.id)===String(c.number))?.name??c?.name;if(!l)return"";let m=s.has(Number(c.number)),u=Math.min(Math.max(+r((c.bbox[0]+c.bbox[2])/2),5),95),_=Math.min(Math.max(+n((c.bbox[1]+c.bbox[3])/2),6),94),h=e.roomNameAnchor?.(String(c.number)),f=h?Math.min(Math.max(h.x,0),100):u,v=h?Math.min(Math.max(h.y,0),100):_;return`<div class="evcc-map-label evcc-map-label--draggable${m?" evcc-map-label--selected":""}" data-action="room-name-drag" data-room="${this.escapeHtml(String(c.number))}" data-cx="${u}" data-cy="${_}" style="left:${f}%;top:${v}%"><span class="evcc-map-label-name">${this.escapeHtml(String(l))}</span></div>`}).join("")},a._renderHiddenRegions=function(e,t){let r=e.hiddenRegions?.()??[];if(!r.length||!(e.isOverlayVisible?.("hidden_regions")??!0)&&!t)return"";let{tx:i,ty:s}=this._overlayTransform(e),c=m=>m.toFixed(2),d="evcc-hidden-region"+(t?" evcc-hidden-region--edit":""),l="";for(let m=0;m<r.length;m++){let u=r[m];if(!Array.isArray(u)||u.length!==4)continue;let _=i(u[0]),h=s(u[1]),f=i(u[2])-_,v=s(u[3])-h;l+=`<div class="${d}" style="left:${c(_)}%;top:${c(h)}%;width:${c(f)}%;height:${c(v)}%">`+(t?`<button class="evcc-hidden-region-del" data-action="delete-hidden-region" data-index="${m}" title="${this.t("map.remove_hidden_area_title")}" aria-label="${this.t("map.remove_hidden_area_aria")}">\xD7</button>`:"")+"</div>"}return l},a._selectedRoomOrder=function(e){let t=(e.getRoomsForActiveMap?.()??[]).filter(n=>n.enabled),r=new Map;return[...t].sort((n,i)=>(n.order??999)-(i.order??999)).forEach((n,i)=>r.set(Number(n.id),i+1)),r},a._renderSelectionScrim=function(e){if(!(e.overlaysAligned?.()??!1))return"";let t=e.mapRenderData?.();if(!t||!t.present)return"";let r=this._selectedRoomOrder(e),n=(e.getRoomsForActiveMap?.()??[]).length;return r.size===0||r.size>=n?"":`<canvas class="evcc-map-image evcc-map-selection-canvas" data-sel-key="${this.escapeHtml(String(t.version)+":"+[...r.keys()].sort((i,s)=>i-s).join(","))}"></canvas>`},a._renderRoomSelection=function(e){let t=e.mapOverlayData?.()??e.mapStateSource?.();if(!t||!t.present||!Array.isArray(t.rooms))return"";let r=this._selectedRoomOrder(e);if(r.size===0)return"";let{tx:n,ty:i}=this._overlayTransform(e),s=d=>d.toFixed(2),c="";for(let d of t.rooms){let l=r.get(Number(d.number));if(l==null||!Array.isArray(d.bbox)||d.bbox.length!==4)continue;let[m,u,_,h]=d.bbox;c+=`<div class="evcc-map-ov-selnum" style="left:${s(n(Math.min(m,_)))}%;top:${s(i(Math.min(u,h)))}%">${l}</div>`}return c},a._renderMapAnimalControls=function(e){return`
      
      <div class="evcc-mascot-group${e.isMascotBarCollapsed?.()??!1?" evcc-mascot-group--collapsed":""}">
        <button
          type="button"
          class="evcc-rooms-view-toggle-btn evcc-mascot-caret"
          data-action="toggle-mascot-bar"
          aria-expanded="${e.isMascotBarCollapsed?.()??!1?"false":"true"}"
          title="${e.isMascotBarCollapsed?.()??!1?this.t("rooms.mascot_bar_show"):this.t("rooms.mascot_bar_hide")}"
          aria-label="${e.isMascotBarCollapsed?.()??!1?this.t("rooms.mascot_bar_show"):this.t("rooms.mascot_bar_hide")}"
        >
          <span aria-hidden="true">${e.isMascotBarCollapsed?.()??!1?"\u25B8":"\u25BE"}</span>
        </button>
        <select
          class="evcc-rooms-animal-select"
          data-action="map-animal-select"
          title="${this.t("rooms.companion_animal")}"
          aria-label="${this.t("rooms.companion_animal")}"
        >
          ${(()=>{let t=window.AnimalSVG?.list?.()??["cat","dog","fox","raccoon","parrot","snake"],r=e.mapAnimalSelection?.()??"cat",n=c=>{let d=dr(c,window.AnimalSVG?.get?.(c)?.label,(l,m,u)=>this.tVocab(l,m,u));return`<option value="${this.escapeHtml(c)}"${r===c?" selected":""}>${d}</option>`},i=t.filter(c=>window.AnimalSVG?.get?.(c)?.memorial);return t.filter(c=>!window.AnimalSVG?.get?.(c)?.memorial).map(n).join("")+(i.length?`<optgroup label="\u{1F308} ${this.t("rooms.rainbow_bridge")}">${i.map(n).join("")}</optgroup>`:"")})()}
        </select>
        <input
          type="range"
          class="evcc-rooms-animal-scale"
          data-action="map-animal-scale"
          min="0.5" max="3" step="0.25"
          value="${e.mapAnimalScale?.()??1}"
          title="${this.t("rooms.icon_size")}"
          aria-label="${this.t("rooms.icon_size")}"
        >
        <button
          class="evcc-rooms-view-toggle-btn${e.mapAnimalEnabled?.()??!0?" active":""}"
          data-action="map-animal-toggle"
          title="${e.mapAnimalEnabled?.()??!0?this.t("rooms.hide_companion"):this.t("rooms.show_companion")}"
          aria-label="${e.mapAnimalEnabled?.()??!0?this.t("rooms.hide_companion"):this.t("rooms.show_companion")}"
          aria-pressed="${e.mapAnimalEnabled?.()??!0?"true":"false"}"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" stroke="none">
            <ellipse cx="8" cy="10.5" rx="3" ry="2.3"/>
            <circle cx="3.8" cy="7" r="1.3"/>
            <circle cx="6.5" cy="4.8" r="1.3"/>
            <circle cx="9.5" cy="4.8" r="1.3"/>
            <circle cx="12.2" cy="7" r="1.3"/>
          </svg>
        </button>
        <button
          class="evcc-rooms-view-toggle-btn${e.mapAnimalFollowsRobot?.()??!1?" active":""}"
          data-action="map-animal-follow-toggle"
          title="${e.mapAnimalFollowsRobot?.()??!1?this.t("rooms.mascot_follow_on"):this.t("rooms.mascot_follow_off")}"
          aria-label="${this.t("rooms.mascot_follows_robot")}"
          aria-pressed="${e.mapAnimalFollowsRobot?.()??!1?"true":"false"}"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
            <circle cx="8" cy="8" r="3"/>
            <line x1="8" y1="0.5" x2="8" y2="3"/><line x1="8" y1="13" x2="8" y2="15.5"/>
            <line x1="0.5" y1="8" x2="3" y2="8"/><line x1="13" y1="8" x2="15.5" y2="8"/>
          </svg>
        </button>
        <button
          class="evcc-rooms-view-toggle-btn${e.mapAnimalMoonwalk?.()??!1?" active":""}"
          data-action="map-animal-moonwalk-toggle"
          title="${e.mapAnimalMoonwalk?.()??!1?this.t("rooms.moonwalk_on"):this.t("rooms.moonwalk_off")}"
          aria-label="${this.t("rooms.mascot_physics")}"
          aria-pressed="${e.mapAnimalMoonwalk?.()??!1?"true":"false"}"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M2.5 11 H11"/><path d="M6 8 L3 11 L6 14"/><circle cx="12.4" cy="4.2" r="1.5" fill="currentColor" stroke="none"/>
          </svg>
        </button>
      </div>`},a._renderMapLayersPanel=function(e){let t=e.mapOverlayVisibility?.()??{},r=e.isLiveImageDisplayed?.()??!1,n=[{key:"current_room",label:this.t("map.layer_current_room")},{key:"robot",label:this.t("map.layer_robot")},{key:"dock",label:this.t("map.layer_dock")},{key:"room_area",label:this.t("map.layer_room_area")},{key:"no_go",label:this.t("map.layer_no_go")},{key:"no_mop",label:this.t("map.layer_no_mop")},{key:"walls",label:this.t("map.layer_walls")},{key:"zones",label:this.t("map.layer_zones")},{key:"path",label:this.t("map.layer_path")},{key:"obstacles",label:this.t("map.layer_obstacles")},{key:"hidden_regions",label:this.t("map.layer_hidden_areas")}],i=e.canDrawHideArea?.()??!1,s=i&&(e.hideDrawMode?.()??!1),c=(e.hiddenRegions?.()??[]).length;return`
      <div class="evcc-map-layers-panel">
        <div class="evcc-map-layers-title">${this.t("map.layers_title")}</div>
        ${r?"":`<div class="evcc-map-layers-hint">${this.t("map.layers_hint")}</div>`}
        <div class="evcc-map-layers-list">
          ${n.map(d=>`
            <label class="evcc-map-layers-row">
              <input type="checkbox" data-action="toggle-map-overlay" data-layer="${d.key}"${t[d.key]?" checked":""}>
              <span>${d.label}</span>
            </label>`).join("")}
        </div>
        ${i?`
        <div class="evcc-map-hide-tools">
          <button class="evcc-map-hide-btn${s?" evcc-map-hide-btn--on":""}"
                  data-action="toggle-hide-draw">
            ${s?this.t("map.hide_done"):this.t("map.hide_area")}
          </button>
          ${c>0?`
          <button class="evcc-map-hide-btn evcc-map-hide-btn--clear" data-action="clear-hidden-regions">
            ${this.t("map.hide_clear",{count:c})}
          </button>`:""}
        </div>
        ${s?`<div class="evcc-map-layers-hint">${this.t("map.hide_draw_hint")}</div>`:""}
        `:""}
      </div>`},a._renderZoneSettingRows=function(e,t="zone-setting"){let r=l=>this.escapeHtml(String(l)),n=e.zoneSettings?.()??[];if(n.length&&t==="zone-setting")return this._renderNativeZoneSettingRows(e,n);let i=e.settingEntities?.()??{},c=[{key:"fan_speed",label:this.t("map.zone_setting_suction")},{key:"clean_mode",label:this.t("map.zone_setting_mode")},{key:"clean_intensity",label:this.t("map.zone_setting_intensity")},{key:"water_level",label:this.t("map.zone_setting_water")}].map(({key:l,label:m})=>{let u=i[l];if(!u)return"";let _=e.entity?.(u),h=_?.attributes?.options??[];if(!_||!h.length)return"";let f=_.state;return`
        <label class="evcc-zone-setting">
          <span class="evcc-zone-setting-label">${m}</span>
          <select class="evcc-zone-setting-select" data-action="${r(t)}"
                  data-entity-id="${r(u)}">
            ${h.map(v=>`<option value="${r(v)}"${v===f?" selected":""}>${this.tVocab(l,v,v)}</option>`).join("")}
          </select>
        </label>`}).join("");return(i.fan_speed?"":this._renderVacuumFanSpeedRow(e))+c};let o={mode:{field:"clean_mode",caption:"map.zone_setting_mode"},suction:{field:"fan_speed",caption:"map.zone_setting_suction"},route:{field:"clean_intensity",caption:"map.zone_setting_intensity"},water:{field:"water_level",caption:"map.zone_setting_water"}};a._renderNativeSettingRows=function(e,t,r={}){let n=c=>this.escapeHtml(String(c)),i=r.action||"zone-native-setting",s=r.read||((c,d)=>e.zoneSettingValue?.(c,d));return(Array.isArray(t)?t:[]).map(c=>{let d=Array.isArray(c?.options)?c.options:[];if(!c?.key||!d.length)return"";let l=c.current!=null&&c.current!==""?c.current:c.default,m=s(c.key,l),u=o[String(c.key)],_=u?this.t(u.caption):n(c.label||c.key),h=f=>u?this.tVocab(u.field,f.value,f.label??f.value):n(f.label??f.value);return`
        <label class="evcc-zone-setting">
          <span class="evcc-zone-setting-label">${_}</span>
          <select class="evcc-zone-setting-select" data-action="${n(i)}"
                  data-setting-key="${n(c.key)}">
            ${d.map(f=>`<option value="${n(f.value)}"${f.value===m?" selected":""}>${h(f)}</option>`).join("")}
          </select>
        </label>`}).join("")},a._renderNativeZoneSettingRows=function(e,t){return this._renderNativeSettingRows(e,t)},a._renderVacuumFanSpeedRow=function(e){let t=c=>this.escapeHtml(String(c)),r=e.vacuumEntityId?.(),n=r?e.entity?.(r):null,i=n?.attributes?.fan_speed_list;if(!n||!Array.isArray(i)||!i.length)return"";let s=n.attributes?.fan_speed;return`
        <label class="evcc-zone-setting">
          <span class="evcc-zone-setting-label">${this.t("map.zone_setting_suction")}</span>
          <select class="evcc-zone-setting-select" data-action="zone-fanspeed">
            ${i.map(c=>`<option value="${t(c)}"${c===s?" selected":""}>${this.tVocab("fan_speed",c,c)}</option>`).join("")}
          </select>
        </label>`},a._renderZonePanel=function(e,t,r,n){let i=this._renderZoneSettingRows(e,"zone-setting"),s=t.map((c,d)=>`
      <li class="evcc-zone-list-item">
        <span class="evcc-zone-list-num">${d+1}</span>
        <button class="evcc-zone-list-del" data-action="zone-remove" data-zone-index="${d}"
                title="${this.t("map.zone_remove",{num:d+1})}" aria-label="${this.t("map.zone_remove",{num:d+1})}">\u2715</button>
      </li>`).join("");return`
      <div class="evcc-zone-panel" role="group" aria-label="${this.t("map.zone_clean")}">
        <div class="evcc-zone-panel-title">${this.t("map.zone_clean")}</div>
        ${i?`
        <div class="evcc-zone-panel-section">
          <div class="evcc-zone-panel-section-title">${this.t("map.zone_settings")}
            <span class="evcc-zone-panel-note">${this.t("map.zone_settings_note")}</span></div>
          ${i}
        </div>`:""}
        <div class="evcc-zone-panel-section">
          <div class="evcc-zone-panel-section-title">${this.t("map.zone_zones")}
            <span class="evcc-zone-panel-note">${r}/${n}</span></div>
          ${r?`<ul class="evcc-zone-list">${s}</ul>`:`<div class="evcc-zone-panel-empty">${this.t("map.zone_empty")}</div>`}
        </div>
        <div class="evcc-zone-panel-actions">
          <button class="evcc-zone-bar-btn evcc-zone-bar-btn--primary"
                  data-action="zone-clean-confirm"${r?"":" disabled"}>${r>1?this.t("map.zone_clean_n",{count:r}):this.t("map.zone_clean_one")}</button>
          ${r?`<button class="evcc-zone-bar-btn" data-action="zone-clear">${this.t("map.zone_clear")}</button>`:""}
          <button class="evcc-zone-bar-btn" data-action="zone-clean-cancel">${this.t("common.cancel")}</button>
        </div>
      </div>`},a._renderMapSegmentPolygon=function(e,t,r,n,i,s){let c=e.polygon_pct;if(!Array.isArray(c)||c.length<3)return"";let d=t.has(String(e.segment_id)),l=Pa(r,s),m=c.map(([u,_])=>`${u},${_}`).join(" ");return`<polygon
      class="evcc-map-polygon${d?" evcc-map-polygon--selected":""}"
      points="${m}"
      style="--seg-color:${l}"
      data-action="toggle-segment"
      data-segment-id="${this.escapeHtml(String(e.segment_id))}"
      data-label="${this.escapeHtml(n??"")}"
      data-hint="${this.escapeHtml(i??"")}"
    />`},a._renderMapAnimal=function(e,t){if(!(e.mapAnimalEnabled?.()??!0))return"";let r=t==="docked"||t==="idle";if((e.mapAnimalFollowsRobot?.()??!1)&&!r){let h=e.mapOverlayData?.()??e.mapStateSource?.();if(h&&Array.isArray(h.robot_anchor)&&h.robot_anchor.length===2){let{tx:f,ty:v}=this._overlayTransform(e),[b,y]=h.robot_anchor,w=e.mascotFacing?.()??1,S=e.mapAnimalMoonwalk?.()??!1?-w:w;return this._animalDivHtml(e,t,(+f(b)).toFixed(2),(+v(y)).toFixed(2),null,S>0)}}let n=e.mapSegments(),i=e.getRoomsForActiveMap?.()??[],s=null,c=h=>{if(h==null)return null;let f=e.segmentIdForRoom?.(h);return f==null?null:n.find(v=>String(v.segment_id)===String(f))??null};if(r){let h=i.find(f=>f.isDockRoom);s=c(h?.id)}if(!s){let h=e.dashboardJobProgress?.(),f=e.mapOverlayData?.()??e.mapStateSource?.(),v=e.mascotDwelledRoomId?.()??f?.current_room??h?.current_room_id;s=c(v)}if(s||(s=n[0]??null),!s)return this._mapAnimalDeviceFallback(e,t,r);let d=e.roomIdForSegment(s.segment_id),l=r?"dock":d!=null?String(d):`seg_${s.segment_id}`,m,u,_=e.roomDotAnchor?.(l);if(_)m=_.pct_x,u=_.pct_y;else{let h=s.polygon_pct;if(!Array.isArray(h)||h.length<3)return"";[m,u]=fr(h)}return this._animalDivHtml(e,t,m,u,l)},a._mapAnimalDeviceFallback=function(e,t,r){let n=e.mapOverlayData?.()??e.mapStateSource?.();if(!n||!n.present)return"";let{tx:i,ty:s}=this._overlayTransform(e);if(r){let l=e.roomDotAnchor?.("dock");if(l)return this._animalDivHtml(e,t,l.pct_x,l.pct_y,"dock");if(Array.isArray(n.dock_anchor)&&n.dock_anchor.length===2)return this._animalDivHtml(e,t,(+i(n.dock_anchor[0])).toFixed(2),(+s(n.dock_anchor[1])).toFixed(2),"dock")}let c=n.current_room,d=c!=null&&Array.isArray(n.rooms)?n.rooms.find(l=>String(l.number)===String(c)):null;if(d&&Array.isArray(d.bbox)&&d.bbox.length===4){let l=(d.bbox[0]+d.bbox[2])/2,m=(d.bbox[1]+d.bbox[3])/2;return this._animalDivHtml(e,t,(+i(l)).toFixed(2),(+s(m)).toFixed(2),null)}return Array.isArray(n.robot_anchor)&&n.robot_anchor.length===2?this._animalDivHtml(e,t,(+i(n.robot_anchor[0])).toFixed(2),(+s(n.robot_anchor[1])).toFixed(2),null):""},a._animalDivHtml=function(e,t,r,n,i,s){let c=Ks(t??""),d=c==="curled",l=e.mapAnimalSelection?.()??"cat",m=e.mapAnimalScale?.()??1,u=e.batteryState?.()??"good",_=Math.round(64*m),h=Math.round(44*m),f=i!=null?` data-action="map-dot-click" data-anchor-key="${this.escapeHtml(String(i))}" title="${d?this.t("map.mascot_dock_home"):this.t("map.mascot_reposition")}"`:` title="${this.t("map.mascot_following")}"`;return`<div class="evcc-map-animal${d?" evcc-map-animal--pulse":""}${i==null?" evcc-map-animal--following":""}${s?" evcc-map-animal--flip":""}" style="left:${r}%;top:${n}%;width:${_}px;height:${h}px"${f}><animal-svg animal="${this.escapeHtml(l)}" pose="${this.escapeHtml(c)}" width="${_}px" height="${h}px" battery-state="${this.escapeHtml(u)}"></animal-svg></div>`},a._renderMapSelectionBar=function(e,t){let r=t.getRoomsForActiveMap?.()??[];return`<div class="evcc-map-selection-bar">${e.map((i,s)=>{let c=t.roomIdForSegment(i.segment_id),d=c!=null?r.find(u=>String(u.id)===String(c)):null,l=d?.name??i.name??i.label??this.t("map.segment_fallback",{id:i.segment_id}),m=d?this._mapRoomSettingsSummary(d):"";return`
        <div
          class="evcc-map-chip"
          data-action="map-chip-activate"
          data-segment-id="${this.escapeHtml(String(i.segment_id))}"
          data-room-id="${c!=null?this.escapeHtml(String(c)):""}"
        >
          <span class="evcc-map-chip-order">${s+1}</span>
          <div class="evcc-map-chip-body">
            <span class="evcc-map-chip-label">${this.escapeHtml(l)}</span>
            ${m?`<span class="evcc-map-chip-settings">${this.escapeHtml(m)}</span>`:""}
          </div>
        </div>
      `}).join("")}</div>`},a._mapRoomSettingsSummary=function(e){let t=[];return e.fanSpeed&&t.push(this.tVocabRaw("fan_speed",e.fanSpeed,e.fanSpeed)),e.waterLevel&&t.push(this.tVocabRaw("water_level",e.waterLevel,e.waterLevel)),t.join(" \xB7 ")},a.renderMapConfigView=function(e){let{state:t}=e,r=t.mapSegmentsData(),n=t.mapImageUrl(),i=t.mapSegments(),s=t.configSelectedSegmentId(),c=t.configSelectedSegment(),d=r?.image_variants??{},l={...r?.summary??{},analyzed_at:r?.analyzed_at},m=t.mapActionStatus?.()??null,u=(t.segmentationMode?.()??"cv")==="custom",_=t.getRoomsForActiveMap?.()??[],h=t.mapZoom?.()??1,f=t.mapTranslateX?.()??0,v=t.mapTranslateY?.()??0,b=t.isLiveBackdropActive?.()??!1,y=b?t.effectiveMapRotation?.()??0:0,w=t.isFurnishedLayoutActive?.()??!1,S=w?t.furnishedRenderMode?.()??"live":"live",k=w&&S!=="live"?` evcc-map-image--furnished-${S}`:"";return`
      <div class="evcc-map-config-view">

        <div class="evcc-map-config-header">
          <button class="evcc-map-config-back" data-action="map-config-back" aria-label="${this.t("map.config_back_aria")}">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="10,3 4,8 10,13"/>
            </svg>
            ${this.t("map.config_back")}
          </button>
          <span class="evcc-map-config-title">${this.t("map.config_title")}</span>
        </div>

        <div class="evcc-map-config-body">

          <div class="evcc-map-container evcc-map-container--config">
            ${n?`<div class="evcc-map-layers" style="transform:translate(${f}px,${v}px) scale(${h});transform-origin:0 0">
                 <div class="evcc-map-content-rotator" style="transform:rotate(${y}deg);--evcc-map-rotation:${y}deg">
                   <img class="evcc-map-image${u&&!b?" evcc-map-image--fill":""}${k}" src="${this.escapeHtml(n)}" alt="${this.t("map.floor_plan_alt")}" draggable="false">
                   ${w&&S!=="live"?this._renderFurnishedArt(t,!0):""}
                   <svg class="evcc-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                     ${u?this._renderComposerShapes(t):i.map((x,M)=>{let F=String(x.segment_id)===String(s??""),N=t.roomIdForSegment(x.segment_id),I=N!=null?_.find(G=>String(G.id)===String(N)):null;return this._renderConfigPolygon(x,s,M,F?t.configSelectedVertexIndex?.()??null:null,h,I?.color)}).join("")}
                   </svg>
                 </div>
                 </div>
                 <div class="evcc-map-zoom-toolbar" aria-label="${this.t("map.zoom_controls_aria")}">
                   <button class="evcc-map-zoom-btn" data-action="map-zoom-out"
                           title="${this.t("map.zoom_out")}" aria-label="${this.t("map.zoom_out")}">\u2212</button>
                   <button class="evcc-map-zoom-btn" data-action="map-zoom-fit"
                           title="${this.t("map.zoom_fit")}" aria-label="${this.t("map.zoom_fit_aria")}">\u2922</button>
                   <button class="evcc-map-zoom-btn" data-action="map-zoom-in"
                           title="${this.t("map.zoom_in")}" aria-label="${this.t("map.zoom_in")}">+</button>
                   <span class="evcc-map-zoom-readout"
                         aria-label="${this.t("map.zoom_level_aria")}">${Math.round(h*100)}${this.t("metrics.unit_percent")}</span>
                 </div>`:`<div class="evcc-map-unavailable">
                   <p>${this.t("map.config_no_image")}</p>
                 </div>`}
          </div>

          <div class="evcc-map-config-side-panel">
            ${w?this._renderFurnishedToolbar(t,m):""}
            ${u?this._renderComposerToolbar(t):c?this._renderSegmentAdjustSection(c,t):`<div class="evcc-map-config-section evcc-map-config-section--hint">
                     <p>${this.t("map.config_click_segment")}</p>
                   </div>`}
          </div>

        </div>

        <div class="evcc-map-config-panel">
          ${this._renderSegmentationToggle(t)}
          ${(t.segmentationMode?.()??"cv")==="custom"?this._renderCustomBackdropSection(d,m,t):this._renderVariantsSection(d,l,m,t)}
        </div>

      </div>
    `},a._renderConfigPolygon=function(e,t,r,n,i=1,s){let c=e.polygon_pct;if(!Array.isArray(c)||c.length<3)return"";let d=String(e.segment_id)===String(t??""),l=Pa(r,s),m=c.map(([f,v])=>`${f},${v}`).join(" "),u=this.escapeHtml(String(e.segment_id)),_=`<polygon
      class="evcc-map-polygon evcc-map-polygon--config"
      points="${m}"
      style="fill:${l};fill-opacity:${d?"0.20":"0.06"};stroke:${d?"#ffffff":l};stroke-width:${d?"1.8":"1.1"};stroke-opacity:${d?"1":"0.7"};vector-effect:non-scaling-stroke"
      data-action="config-select-segment"
      data-segment-id="${u}"
    />`,h="";return d&&(h=c.map(([f,v],b)=>{let y=n===b;return`<circle
          class="evcc-map-vertex-dot${y?" evcc-map-vertex-dot--selected":""}"
          cx="${f}" cy="${v}" r="${((y?1.1:.65)/i).toFixed(3)}"
          style="fill:${y?"#ffdd00":l};stroke:${y?"#000":"rgba(0,0,0,0.55)"};stroke-width:0.9;pointer-events:all;cursor:pointer;vector-effect:non-scaling-stroke"
          data-action="select-vertex"
          data-segment-id="${u}"
          data-vertex-index="${b}"
        />`}).join("")),`<g>${_}${h}</g>`},a._formatAnalyzedAt=function(e){if(!e)return null;let t=new Date(e);if(isNaN(t))return null;let r=Date.now()-t.getTime(),n=Math.floor(r/6e4);if(n<1)return this.t("relative.just_now");if(n<60)return this.t("relative.minutes_ago",{count:n});let i=Math.floor(n/60);if(i<24)return this.t("relative.hours_ago",{count:i});let s=Math.floor(i/24);if(s<14)return this.t("relative.days_ago",{count:s});let c=String(this._i18nLanguage?.()??""),d={month:"short",day:"numeric"};try{return t.toLocaleDateString(c||void 0,d)}catch(l){if(!(l instanceof RangeError))throw l;return t.toLocaleDateString(void 0,d)}},a._renderSegmentationToggle=function(e){let t=e.segmentationMode?.()??"cv",r=e.customLayouts?.()??[],n=e.activeCustomLayoutId?.(),i=e.isLayoutEditorOpen?.(),s=e.layoutEditorMode?.()??"new",c=e.layoutDraftName?.()??"",d=w=>this.escapeHtml(String(w)),l=e.cvAvailable?.()??!0,m={numpy:"numpy",pillow:"Pillow",scipy:"scipy",scipy_ndimage:"scipy"},u=[...new Set((e.cvMissing?.()??[]).map(w=>m[w]??w))].join(", ")||"numpy, Pillow, scipy",_=l?`
      <button class="evcc-map-mode-btn${t==="cv"?" evcc-map-mode-btn--active":""}"
        data-action="set-segmentation-mode" data-mode="cv"
        title="${this.t("map.seg_cv_title")}">${this.t("map.seg_cv")}</button>`:"",h=r.filter(w=>w.backdrop_source!=="live").map(w=>`
      <button class="evcc-map-mode-btn${t==="custom"&&String(w.id)===String(n)?" evcc-map-mode-btn--active":""}"
        data-action="set-active-custom-layout" data-layout-id="${d(w.id)}"
        title="${this.t("map.seg_custom_layout_title",{name:d(w.name)})}">${d(w.name)}</button>`).join(""),f=!!e.liveMapImageEntity?.(),v=t==="custom"&&e.activeCustomLayout?.()?.backdrop_source==="live",b=f?`
      <button class="evcc-map-mode-btn${v?" evcc-map-mode-btn--active":""}"
        data-action="select-or-create-live-layout"
        title="${this.t("map.seg_live_title")}">${this.t("map.seg_live")}</button>`:"",y=`
      <button class="evcc-map-mode-btn" data-action="open-new-layout"
        title="${this.t("map.seg_new_title")}">${this.t("map.seg_new")}</button>`;return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.seg_title")}</div>
        <div class="evcc-map-mode-toggle">
          ${b}${_}${h}${y}
        </div>
        ${l?"":`
        <div class="evcc-map-cv-unavailable">
          ${this.tRaw("map.seg_cv_unavailable",{packages:d(u)})}
        </div>`}
        ${i?`
        <div class="evcc-compose-tools">
          <input type="text" class="evcc-map-config-input" data-layout-field="name"
            value="${d(c)}" placeholder="${this.t("map.layout_name_placeholder")}" />
          <button class="evcc-map-config-btn evcc-map-config-btn--primary"
            data-action="${s==="rename"?"rename-layout-save":"create-layout-save"}"
          >${s==="rename"?this.t("common.save"):this.t("map.layout_create")}</button>
          <button class="evcc-map-config-btn" data-action="cancel-layout-editor">${this.t("common.cancel")}</button>
        </div>`:""}
        ${t==="custom"&&n?`
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="open-rename-layout">${this.t("common.rename")}</button>
          <button class="evcc-map-config-btn evcc-map-config-btn--danger" data-action="delete-layout">${this.t("map.layout_delete")}</button>
        </div>`:""}
      </div>
    `},a._renderCustomBackdropSection=function(e,t,r){let n=r?.activeCustomLayout?.()?.backdrop_variant||"custom",i=e?.[n],s=t?.type==="upload"&&t?.variant===n&&t?.status==="busy",c=t?.type==="upload"&&t?.variant===n&&t?.status==="error",d=i?`${i.width} \xD7 ${i.height}`:this.t("map.backdrop_none"),l=i?"evcc-map-variant-status--ok":"evcc-map-variant-status--missing";return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.backdrop_title")}</div>
        <div class="evcc-map-variant-row">
          <div class="evcc-map-variant-info">
            <span class="evcc-map-variant-label">${this.t("map.backdrop_image_label")}</span>
            <span class="evcc-map-variant-hint">${this.t("map.backdrop_image_hint")}</span>
          </div>
          <span class="evcc-map-variant-status ${l}">${d}</span>
          ${c?`<span class="evcc-map-action-status evcc-map-action-status--error">${t.message?this.escapeHtml(t.message):this.t("map.upload_failed")}</span>`:""}
          <button
            class="evcc-map-config-btn${s?" evcc-map-config-btn--busy":""}"
            data-action="upload-map-variant"
            data-variant="${this.escapeHtml(n)}"
            ${s?"disabled":""}
          >${s?this.t("map.uploading"):i?this.t("map.replace"):this.t("map.upload")}</button>
        </div>
      </div>
    `},a._renderComposerShapes=function(e){let t=e.composeDraft?.()??[],r=e.composeSelectedId?.(),n=l=>l.group??l.id,i={};for(let l of t)i[n(l)]=(i[n(l)]||0)+1;let s=["#5ac8fa","#ffd60a","#ff9f0a","#bf5af2","#30d158","#ff6482"],c={},d=0;for(let l of t){let m=n(l);i[m]>=2&&!(m in c)&&(c[m]=s[d++%s.length])}return t.map(l=>this._renderComposerShape(l,l.id===r,c[n(l)]??null)).join("")},a._renderComposerShape=function(e,t,r){let n="evcc-compose-shape";t&&(n+=" evcc-compose-shape--selected"),e.op==="subtract"&&(n+=" evcc-compose-shape--cut");let i=r?` style="--evcc-grp:${r}"`:"",s,c,d="";e.type==="circle"?(s="ellipse",c=`cx="${e.cx}" cy="${e.cy}" rx="${e.r}" ry="${e.r}"`):e.type==="polygon"?(s="polygon",c=`points="${(e.points||[]).map(([u,_])=>`${u},${_}`).join(" ")}"`):(s="rect",c=`x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}"`,e.angle&&(d=` transform="rotate(${e.angle} ${e.x+e.w/2} ${e.y+e.h/2})"`));let l=t?`<${s} class="evcc-compose-shape-halo"${d} ${c}/>`:"",m=`<${s} class="${n}"${i}${d} data-action="compose-select" data-shape-id="${this.escapeHtml(String(e.id))}" ${c}/>`;return l+m},a._renderComposerToolbar=function(e){let t=e.composeDraft?.().length??0,r=e.composeSelectedId?.()!=null,n=e.mapActionStatus?.()??null,i=n?.type==="compose-save"&&n?.status==="busy",s=n?.type==="compose-save"&&n?.status==="error";return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.compose_rooms")}</div>
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="compose-add" data-shape-type="rect">${this.t("map.compose_add_rect")}</button>
          <button class="evcc-map-config-btn" data-action="compose-add" data-shape-type="circle">${this.t("map.compose_add_circle")}</button>
        </div>
        <div class="evcc-map-config-adj-meta">${this.t("map.compose_shape_count",{count:t})}${r?"":t?this.t("map.compose_tap_to_edit"):this.t("map.compose_add_to_start")}</div>
      </div>
      ${this._renderComposerSelectedControls(e)}
      ${this._renderComposerRoomAssign(e)}
      <div class="evcc-map-config-section">
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn evcc-map-config-btn--danger" data-action="compose-delete" ${r?"":"disabled"}>${this.t("common.delete")}</button>
          <button class="evcc-map-config-btn" data-action="compose-clear" ${t?"":"disabled"}>${this.t("map.compose_clear_all")}</button>
        </div>
        <button
          class="evcc-map-config-btn evcc-map-config-btn--primary${i?" evcc-map-config-btn--busy":""}"
          data-action="compose-save"
          ${t&&!i?"":"disabled"}
        >${i?this.t("common.saving"):this.t("map.compose_save")}</button>
        ${s?`<span class="evcc-map-action-status evcc-map-action-status--error">${n.message?this.escapeHtml(n.message):this.t("map.save_failed")}</span>`:""}
      </div>
    `},a._floorPlacementTarget=function(e,t){if(!t||typeof t!="object")return null;let r=t.id??t.room_id;if(r==null||String(r)==="")return null;let n=et({floor_type:t.floor_type??t.floorType??"",carpet_type:t.carpet_type??t.carpetType??"",floor_material:t.floor_material??t.floorMaterial??""});if(n==="default"||ea(Se[n]))return null;let i=t.floor_fit??t.floorFit,s=i&&typeof i=="object"&&!Array.isArray(i)?i:{},c=e?.floorFitDraft?.(r),d=c!=null,l=e?.floorRotDraft?.(r),m=ht(l??(Number(t.floor_rotation??t.floorRotation??0)||0));return{roomId:String(r),roomName:String(t.name??t.room_name??r),fit:tt(d?c:s),saved:s,rotation:m,dirty:d}},a.renderFloorPlacementPanel=function(e){let r=(e.getRoomsForActiveMap?.()??[]).filter(S=>this._floorPlacementTarget(e,S));if(!r.length)return"";let n=e.floorPlacementRoomId?.(),i=r.find(S=>String(S.id??S.room_id)===String(n))??(r.length===1?r[0]:null),s=r.length>1?`<div class="evcc-floor-place-rooms">${r.map(S=>{let k=String(S.id??S.room_id);return`<button class="evcc-map-config-btn${i&&String(i.id??i.room_id)===k?" evcc-map-config-btn--primary":""}"
                    data-action="floor-place-room" data-room-id="${k}"
                    >${this.escapeHtml(String(S.name??k))}</button>`}).join("")}</div>`:"";if(!i)return`<div class="evcc-map-config-section evcc-floor-place-panel">
        <div class="evcc-map-config-section-title">${this.t("setup.floor_fit")}</div>
        ${s}
        <div class="evcc-map-config-adj-meta">${this.t("map.floor_place_pick_room")}</div>
      </div>`;let c=this._floorPlacementTarget(e,i),d=c.roomId,l=c.fit,m=e.floorFitStep?.()??3,u=m*.02,_=e.mapActionStatus?.()?.type==="floor-fit-save"&&e.mapActionStatus?.()?.status==="busy",h=(S,k,x,M)=>`
      <button class="evcc-map-nudge-btn" data-action="floor-fit-move"
        data-room-id="${d}" data-dx="${S}" data-dy="${k}"
        title="${this.escapeHtml(M)}">${x}</button>`,f=Number(l.scale)||1,v=(S,k,x,M)=>`
      <button class="evcc-map-config-btn" data-action="floor-fit-zoom"
        data-room-id="${d}" data-mult="${S}"
        title="${this.escapeHtml(x)}"${M?" disabled":""}>${k}</button>`,b=(S,k)=>`
      <button class="evcc-map-config-btn${m===S?" evcc-map-config-btn--primary":""}"
        data-action="floor-fit-step" data-step="${S}">${k}</button>`,y=S=>(Number(S)||0).toFixed(2),w=(S,k,x)=>`
      <button class="evcc-map-config-btn" data-action="floor-fit-rotate"
        data-room-id="${d}" data-delta="${S}"
        title="${this.escapeHtml(x)}">${k}</button>`;return`
      <div class="evcc-map-config-section evcc-floor-place-panel">
        <div class="evcc-map-config-section-title">${this.t("setup.floor_fit")}</div>
        ${s}
        <div class="evcc-compose-tools">
          ${b(1,this.t("map.compose_step_fine"))}${b(3,this.t("map.compose_step_med"))}${b(7,this.t("map.compose_step_coarse"))}
        </div>
        <div class="evcc-map-nudge-pad">
          <div class="evcc-map-nudge-row">${h(0,-1,"\u2191",this.t("map.nudge_up"))}</div>
          <div class="evcc-map-nudge-row">${h(-1,0,"\u2190",this.t("map.nudge_left"))}${h(1,0,"\u2192",this.t("map.nudge_right"))}</div>
          <div class="evcc-map-nudge-row">${h(0,1,"\u2193",this.t("map.nudge_down"))}</div>
        </div>
        <div class="evcc-compose-tools">
          ${w(-45,"\u27F2",this.t("map.rotate_left"))}
          ${w(45,"\u27F3",this.t("map.rotate_right"))}
          <span class="evcc-map-config-adj-meta">${this.escapeHtml(this.t("setup.floor_rotation_deg",{deg:Math.round(c.rotation)}))}</span>
        </div>
        <div class="evcc-compose-tools">
          ${v(1.1,"+",this.t("setup.floor_fit_zoom_in"),f>=4)}
          ${v(1/1.1,"\u2212",this.t("setup.floor_fit_zoom_out"),f<=.25)}
          <button class="evcc-map-config-btn" data-action="floor-fit-reset"
            data-room-id="${d}">${this.t("setup.floor_fit_reset")}</button>
        </div>
        <div class="evcc-map-config-adj-meta">${this.escapeHtml(this.t("setup.floor_fit_readout",{x:y(l.tx),y:y(l.ty),scale:(Number(l.scale)||1).toFixed(2)}))}${_?" \xB7 "+this.escapeHtml(this.t("common.saving")):""}</div>
      </div>`},a._renderFurnishedToolbar=function(e,t){let r=!!e.furnishedHomeArtUrl?.(),n=e.furnishedRenderMode?.()??"live",i=e.furnishedArtTransform?.()??{scale:1,rotation:0},s=t?.type==="upload"&&t?.variant==="furnished-art"&&t?.status==="busy",c=t?.type==="upload"&&t?.variant==="furnished-art"&&t?.status==="error",d=t?.type==="export"&&t?.variant==="furnished-map"&&t?.status==="error",l=!e.mapImageSize?.(),m=(u,_,h)=>`
      <button class="evcc-map-config-btn${n===u?" evcc-map-config-btn--primary":""}"
        data-action="furnished-render-mode" data-mode="${u}" title="${h}"
        ${r||u==="live"?"":"disabled"}>${_}</button>`;return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.furnished_title")}</div>
        <div class="evcc-map-config-adj-meta">
          ${this.t("map.furnished_intro")}
        </div>
        <div class="evcc-map-config-adj-meta">
          ${this.t("map.furnished_tip")}
        </div>
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="furnished-export-map"
            title="${this.t("map.furnished_export_title")}">${this.t("map.furnished_export")}</button>
        </div>
        ${d?`<span class="evcc-map-action-status evcc-map-action-status--error">${t.message?this.escapeHtml(t.message):this.t("map.furnished_export_failed")}</span>`:""}
        ${l?`<div class="evcc-map-action-status evcc-map-action-status--error">
          ${this.t("map.furnished_no_size")}</div>`:""}
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn${s?" evcc-map-config-btn--busy":""}"
            data-action="upload-furnished-art" ${s?"disabled":""}>
            ${s?this.t("map.uploading"):r?this.t("map.furnished_replace_art"):this.t("map.furnished_upload_art")}</button>
          ${r?`<button class="evcc-map-config-btn evcc-map-config-btn--danger"
            data-action="furnished-art-clear" title="${this.t("map.furnished_reset_title")}">${this.t("map.furnished_reset")}</button>`:""}
        </div>
        ${c?`<span class="evcc-map-action-status evcc-map-action-status--error">${t.message?this.escapeHtml(t.message):this.t("map.upload_failed")}</span>`:""}
      </div>
      ${r?`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.furnished_render_mode")}</div>
        <div class="evcc-compose-tools">
          ${m("live",this.t("map.furnished_mode_live"),this.t("map.furnished_mode_live_title"))}
          ${m("blend",this.t("map.furnished_mode_blend"),this.t("map.furnished_mode_blend_title"))}
          ${m("art",this.t("map.furnished_mode_art"),this.t("map.furnished_mode_art_title"))}
        </div>
      </div>
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.furnished_align")}</div>
        <div class="evcc-map-config-adj-meta">${this.t("map.furnished_align_hint")}</div>
        <div class="evcc-map-nudge-pad">
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="furnished-art-nudge" data-dx="0" data-dy="-1" title="${this.t("map.nudge_up")}">\u2191</button>
          </div>
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="furnished-art-nudge" data-dx="-1" data-dy="0" title="${this.t("map.nudge_left")}">\u2190</button>
            <button class="evcc-map-nudge-btn" data-action="furnished-art-nudge" data-dx="1" data-dy="0" title="${this.t("map.nudge_right")}">\u2192</button>
          </div>
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="furnished-art-nudge" data-dx="0" data-dy="1" title="${this.t("map.nudge_down")}">\u2193</button>
          </div>
        </div>
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="furnished-art-scale" data-factor="0.9" title="${this.t("map.scale_shrink")}">${this.t("map.scale_minus")}</button>
          <button class="evcc-map-config-btn" data-action="furnished-art-scale" data-factor="1.111" title="${this.t("map.scale_grow")}">${this.t("map.scale_plus")}</button>
          <span class="evcc-map-config-adj-meta">${Math.round((Number(i.scale)||1)*100)}${this.t("metrics.unit_percent")}</span>
        </div>
        <div class="evcc-map-furnished-rotate">
          <button class="evcc-map-config-btn" data-action="furnished-art-rotate" data-deg="-90" title="${this.t("map.rotate_left_90")}">\u21BA 90\xB0</button>
          <button class="evcc-map-config-btn" data-action="furnished-art-rotate" data-deg="-1" title="${this.t("map.rotate_left_1")}">\u22121\xB0</button>
          <button class="evcc-map-config-btn" data-action="furnished-art-rotate" data-deg="-0.1" title="${this.t("map.rotate_left_01")}">\u22120.1\xB0</button>
          <span class="evcc-map-config-adj-meta evcc-map-furnished-rotate-readout">${(Number(i.rotation)||0).toFixed(1)}\xB0</span>
          <button class="evcc-map-config-btn" data-action="furnished-art-rotate" data-deg="0.1" title="${this.t("map.rotate_right_01")}">+0.1\xB0</button>
          <button class="evcc-map-config-btn" data-action="furnished-art-rotate" data-deg="1" title="${this.t("map.rotate_right_1")}">+1\xB0</button>
          <button class="evcc-map-config-btn" data-action="furnished-art-rotate" data-deg="90" title="${this.t("map.rotate_right_90")}">\u21BB 90\xB0</button>
        </div>
        <div class="evcc-map-furnished-trim">
          <span class="evcc-map-config-adj-meta">${this.t("map.furnished_fine_trim")}</span>
          <input type="range" class="evcc-map-furnished-rotate-slider"
                 data-action="furnished-art-rotate-slider"
                 min="-15" max="15" step="0.1" value="0"
                 aria-label="${this.t("map.furnished_fine_trim_aria")}">
        </div>
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn evcc-map-config-btn--primary" data-action="furnished-art-save" title="${this.t("map.furnished_save_align_title")}">${this.t("map.furnished_save_align")}</button>
        </div>
      </div>`:""}
    `},a._renderComposerSelectedControls=function(e){let t=e.composeSelectedId?.();if(t==null)return"";let r=e.composeDraft?.()??[],n=r.find(h=>h.id===t);if(!n)return"";let i=n.group??n.id,s=r.filter(h=>(h.group??h.id)===i).length,c=e.composeMergeFrom?.()===n.id,d=r.length,l=e.composeMoveScope?.()??"room",m=e.composeStep?.()??3,u=(h,f,v,b)=>`
      <button class="evcc-map-nudge-btn" data-action="compose-move"
        data-dx="${h}" data-dy="${f}" title="${b}">${v}</button>`,_=(h,f)=>`
      <button class="evcc-map-config-btn${m===h?" evcc-map-config-btn--primary":""}"
        data-action="compose-step" data-step="${h}">${f}</button>`;return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.compose_selected")} <em>${this.tVocab("compose_shape",n.type,n.type)}</em></div>
        <div class="evcc-compose-tools">
          ${_(1,this.t("map.compose_step_fine"))}${_(3,this.t("map.compose_step_med"))}${_(7,this.t("map.compose_step_coarse"))}
        </div>
        ${s>=2?`
        <div class="evcc-map-config-adj-meta">${this.t("map.compose_move_prompt")}</div>
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn${l==="room"?" evcc-map-config-btn--primary":""}"
            data-action="compose-move-scope" data-scope="room" title="${this.t("map.compose_scope_room_title")}">${this.t("map.compose_scope_room")}</button>
          <button class="evcc-map-config-btn${l==="piece"?" evcc-map-config-btn--primary":""}"
            data-action="compose-move-scope" data-scope="piece" title="${this.t("map.compose_scope_piece_title")}">${this.t("map.compose_scope_piece")}</button>
        </div>`:""}
        <div class="evcc-map-nudge-pad">
          <div class="evcc-map-nudge-row">${u(0,-1,"\u2191",this.t("map.nudge_up"))}</div>
          <div class="evcc-map-nudge-row">${u(-1,0,"\u2190",this.t("map.nudge_left"))}${u(1,0,"\u2192",this.t("map.nudge_right"))}</div>
          <div class="evcc-map-nudge-row">${u(0,1,"\u2193",this.t("map.nudge_down"))}</div>
        </div>
        <div class="evcc-map-config-adj-meta">${this.t("map.compose_tap_to_drop")}</div>
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="compose-scale" data-factor="0.85" title="${this.t("map.scale_shrink")}">${this.t("map.scale_minus")}</button>
          <button class="evcc-map-config-btn" data-action="compose-scale" data-factor="1.18" title="${this.t("map.scale_grow")}">${this.t("map.scale_plus")}</button>
        </div>
        ${n.type==="rect"?`
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="compose-resize" data-dim="w" data-delta="-1">${this.t("map.resize_w_minus")}</button>
          <button class="evcc-map-config-btn" data-action="compose-resize" data-dim="w" data-delta="1">${this.t("map.resize_w_plus")}</button>
          <button class="evcc-map-config-btn" data-action="compose-resize" data-dim="h" data-delta="-1">${this.t("map.resize_h_minus")}</button>
          <button class="evcc-map-config-btn" data-action="compose-resize" data-dim="h" data-delta="1">${this.t("map.resize_h_plus")}</button>
        </div>`:""}
        ${n.type!=="circle"?`
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="compose-rotate" data-deg="-15" title="${this.t("map.rotate_left")}">${this.t("map.rotate_ccw")}</button>
          <button class="evcc-map-config-btn" data-action="compose-rotate" data-deg="15" title="${this.t("map.rotate_right")}">${this.t("map.rotate_cw")}</button>
        </div>`:""}
        <div class="evcc-compose-tools">
          ${c?`<button class="evcc-map-config-btn evcc-map-config-btn--primary" data-action="compose-merge-cancel" title="${this.t("map.compose_merge_stop_title")}">${this.t("map.compose_merge_cancel")}</button>`:`<button class="evcc-map-config-btn" data-action="compose-merge-start" ${d<2?"disabled":""} title="${this.t("map.compose_merge_start_title")}">${this.t("map.compose_merge")}</button>`}
          ${s>=2?`<button class="evcc-map-config-btn" data-action="compose-split" title="${this.t("map.compose_split_title")}">${this.t("map.compose_split")}</button>`:""}
        </div>
        ${s>=2?`
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn${n.op==="subtract"?" evcc-map-config-btn--primary":""}"
            data-action="compose-toggle-op"
            title="${n.op==="subtract"?this.t("map.compose_cutout_on_title"):this.t("map.compose_cutout_off_title")}"
          >${n.op==="subtract"?this.t("map.compose_cutout_on"):this.t("map.compose_cutout_off")}</button>
        </div>`:""}
        <div class="evcc-compose-tools">
          <button class="evcc-map-config-btn" data-action="compose-deselect" title="${this.t("map.compose_done_title")}">${this.t("map.compose_done")}</button>
        </div>
      </div>
    `},a._renderComposerRoomAssign=function(e){let t=e.composeSelectedId?.();if(t==null)return"";let r=e.composeDraft?.()??[],n=r.find(l=>l.id===t);if(!n)return"";let i=e.getRoomsForActiveMap?.()??[];if(!i.length)return`
        <div class="evcc-map-config-section evcc-map-config-section--hint">
          <p>${this.t("map.compose_no_rooms")}</p>
        </div>`;let s=l=>l.group??l.id,c=s(n),d=i.map(l=>{let m=n.room_id!=null&&String(l.id)===String(n.room_id),u=!m&&r.some(h=>s(h)!==c&&h.room_id!=null&&String(h.room_id)===String(l.id)),_="evcc-map-room-assign-chip";return m&&(_+=" evcc-map-room-assign-chip--linked"),u&&(_+=" evcc-map-room-assign-chip--taken"),`
        <button class="${_}" data-action="compose-assign-room"
          data-shape-id="${this.escapeHtml(String(n.id))}"
          data-room-id="${this.escapeHtml(String(l.id))}"
          ${u?"disabled":""}
          title="${u?this.t("map.assign_taken_shape"):m?this.t("map.assign_unlink"):this.t("map.assign_link_to",{name:this.escapeHtml(l.name)})}"
        >${this.escapeHtml(l.name)}${m?" \u2713":""}</button>`}).join("");return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.link_to_room")}</div>
        <div class="evcc-map-room-assign-chips">${d}</div>
      </div>`},a._renderVariantsSection=function(e,t,r,n){let i=n?.mapVariantDeleteArmed?.()??null,s=Zs.map(({key:_})=>{let h=e[_],f=r?.type==="upload"&&r?.variant===_&&r?.status==="busy",v=r?.type==="analyze"&&r?.variant===_&&r?.status==="busy",b=f||v,y=r?.type==="upload"&&r?.variant===_&&r?.status==="error",w=h?`${h.width} \xD7 ${h.height}`:this.t("map.variant_not_uploaded"),S=h?"evcc-map-variant-status--ok":"evcc-map-variant-status--missing",k=f?this.t("map.uploading"):v?this.t("map.analyzing_progress"):this.t("map.upload");return`
        <div class="evcc-map-variant-row">
          <div class="evcc-map-variant-info">
            <span class="evcc-map-variant-label">${this.t(`map.variant_${_}_label`)}</span>
            <span class="evcc-map-variant-hint">${this.t(`map.variant_${_}_hint`)}</span>
          </div>
          <span class="evcc-map-variant-status ${S}">${w}</span>
          ${y?`<span class="evcc-map-action-status evcc-map-action-status--error">
                 ${r.message?this.escapeHtml(r.message):this.t("map.upload_failed")}
               </span>`:""}
          <button
            class="evcc-map-config-btn${b?" evcc-map-config-btn--busy":""}"
            data-action="upload-map-variant"
            data-variant="${_}"
            ${b?"disabled":""}
          >${k}</button>
          ${h?(()=>{let x=i===_,M=r?.type==="delete"&&r?.variant===_&&r?.status==="busy",F=M?this.t("map.deleting"):x?this.t("map.confirm_delete"):this.t("common.delete");return`
              <button
                class="${"evcc-map-config-btn evcc-map-config-btn--danger"+(x?" evcc-map-config-btn--confirm":"")+(M?" evcc-map-config-btn--busy":"")}"
                data-action="delete-map-variant"
                data-variant="${_}"
                title="${x?this.t("map.delete_variant_confirm_title"):this.t("map.delete_variant_title")}"
                ${M?"disabled":""}
              >${F}</button>
              ${x?`
                <button
                  class="evcc-map-config-btn"
                  data-action="cancel-delete-map-variant"
                  title="${this.t("map.cancel_delete_title")}"
                >${this.t("common.cancel")}</button>
              `:""}
            `})():""}
          <!-- File input is created in-memory by the click binding (bindings/map.js).
               Keeping it out of the DOM avoids re-render orphan issues when HA pushes
               state updates between picker open and file selection. -->
        </div>
      `}).join(""),c=t.segment_count??t.count??0,d=t.adjusted_count??0,l=r?.type==="analyze"&&r?.status==="busy",m=r?.type==="analyze"&&r?.status==="error",u=this._formatAnalyzedAt(t.analyzed_at);return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.image_variants")}</div>
        ${s}
        <div class="evcc-map-config-analyze-row">
          <span class="evcc-map-config-seg-count">
            ${m?`<span class="evcc-map-action-status evcc-map-action-status--error">
                   ${r.message?this.escapeHtml(r.message):this.t("map.analysis_failed")}
                 </span>`:c>0?`${this.t("map.seg_count",{count:c})}${d>0?this.t("map.seg_adjusted",{count:d}):""}${u?` \xB7 ${u}`:""}`:this.t("map.no_segments")}
          </span>
          <button
            class="evcc-map-config-btn evcc-map-config-btn--primary${l?" evcc-map-config-btn--busy":""}"
            data-action="analyze-map"
            ${l?"disabled":""}
          >${l?this.t("map.analyzing"):c>0?this.t("map.reanalyse"):this.t("map.analyse_map")}</button>
        </div>
      </div>
    `},a._renderSegmentAdjustSection=function(e,t){let r=e.name??e.label??this.t("map.segment_fallback",{id:e.segment_id}),n=this.escapeHtml(String(e.segment_id));return`
      ${this._renderTranslationSection(e,t,n,r)}
      ${this._renderEdgeSection(e,t,n)}
      ${this._renderVertexSection(e,t,n)}
      ${this._renderRoomAssignSection(e,t)}
    `},a._renderTranslationSection=function(e,t,r,n){let i=t.mapNudgeStep(),s=e.translation_offset,c=Array.isArray(s)?s[0]??0:s?.x??0,d=Array.isArray(s)?s[1]??0:s?.y??0;return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">
          ${this.t("map.adjusting")} <em>${this.escapeHtml(n)}</em>
        </div>
        <div class="evcc-map-config-adj-meta">${this.t("map.offset_label",{x:c,y:d})}</div>
        <div class="evcc-map-nudge-pad">
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="nudge-segment"
              data-segment-id="${r}" data-dx="0" data-dy="-${i.y}" title="${this.t("map.nudge_up")}">\u2191</button>
          </div>
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="nudge-segment"
              data-segment-id="${r}" data-dx="-${i.x}" data-dy="0" title="${this.t("map.nudge_left")}">\u2190</button>
            <button class="evcc-map-nudge-btn evcc-map-nudge-btn--reset"
              data-action="reset-segment-adjustment"
              data-segment-id="${r}" title="${this.t("map.reset_translation")}">\u25CB</button>
            <button class="evcc-map-nudge-btn" data-action="nudge-segment"
              data-segment-id="${r}" data-dx="${i.x}" data-dy="0" title="${this.t("map.nudge_right")}">\u2192</button>
          </div>
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="nudge-segment"
              data-segment-id="${r}" data-dx="0" data-dy="${i.y}" title="${this.t("map.nudge_down")}">\u2193</button>
          </div>
        </div>
      </div>
    `},a._renderEdgeSection=function(e,t,r){let n=t.mapNudgeStep(),i=e.edge_adjustment??{},c=[{key:"top",label:this.t("map.edge_top"),stepKey:"y"},{key:"bottom",label:this.t("map.edge_bottom"),stepKey:"y"},{key:"left",label:this.t("map.edge_left"),stepKey:"x"},{key:"right",label:this.t("map.edge_right"),stepKey:"x"}].map(({key:d,label:l,stepKey:m})=>{let u=i[d]??0,_=n[m];return`
        <div class="evcc-map-edge-row">
          <span class="evcc-map-edge-label">${l}</span>
          <button class="evcc-map-nudge-btn evcc-map-nudge-btn--edge"
            data-action="adjust-edge" data-segment-id="${r}"
            data-edge="${d}" data-delta="-${_}" title="${this.t("map.edge_contract",{edge:l})}">\u2212</button>
          <span class="evcc-map-edge-val">${u>0?"+":""}${u}</span>
          <button class="evcc-map-nudge-btn evcc-map-nudge-btn--edge"
            data-action="adjust-edge" data-segment-id="${r}"
            data-edge="${d}" data-delta="${_}" title="${this.t("map.edge_expand",{edge:l})}">+</button>
        </div>
      `}).join("");return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.edges")}</div>
        <div class="evcc-map-edge-grid">${c}</div>
      </div>
    `},a._renderVertexSection=function(e,t,r){let n=e.polygon_pct??e.polygon_pixel??[],i=e.vertex_adjustment??[],s=t.configSelectedVertexIndex?.(),c=t.mapNudgeStep();if(n.length===0)return"";let d={};i.forEach(u=>{d[u.index]=u});let l=n.map((u,_)=>{let h=s===_,f=d[_]!=null,v="evcc-map-vertex-chip";return h&&(v+=" evcc-map-vertex-chip--selected"),f&&(v+=" evcc-map-vertex-chip--adjusted"),`<button class="${v}" data-action="select-vertex"
        data-segment-id="${r}" data-vertex-index="${_}">${_}</button>`}).join(""),m="";if(s!=null&&s<n.length){let u=d[s],_=u?.delta_x??0,h=u?.delta_y??0;m=`
        <div class="evcc-map-config-adj-meta">V${s}: ${_>=0?"+":""}${_}, ${h>=0?"+":""}${h} px</div>
        <div class="evcc-map-nudge-pad">
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="nudge-vertex"
              data-segment-id="${r}" data-vertex-index="${s}"
              data-dx="0" data-dy="-${c.y}" title="${this.t("map.nudge_vertex_up")}">\u2191</button>
          </div>
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="nudge-vertex"
              data-segment-id="${r}" data-vertex-index="${s}"
              data-dx="-${c.x}" data-dy="0" title="${this.t("map.nudge_vertex_left")}">\u2190</button>
            <button class="evcc-map-nudge-btn evcc-map-nudge-btn--reset"
              data-action="reset-vertex"
              data-segment-id="${r}" data-vertex-index="${s}"
              title="${this.t("map.reset_vertex")}">\u25CB</button>
            <button class="evcc-map-nudge-btn" data-action="nudge-vertex"
              data-segment-id="${r}" data-vertex-index="${s}"
              data-dx="${c.x}" data-dy="0" title="${this.t("map.nudge_vertex_right")}">\u2192</button>
          </div>
          <div class="evcc-map-nudge-row">
            <button class="evcc-map-nudge-btn" data-action="nudge-vertex"
              data-segment-id="${r}" data-vertex-index="${s}"
              data-dx="0" data-dy="${c.y}" title="${this.t("map.nudge_vertex_down")}">\u2193</button>
          </div>
        </div>
      `}return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.vertices")}</div>
        <div class="evcc-map-vertex-chips">${l}</div>
        ${m}
      </div>
    `},a._renderRoomAssignSection=function(e,t){let r=t.getRoomsForActiveMap?.()??[],n=t.roomIdForSegment(e.segment_id),i=this.escapeHtml(String(e.segment_id));if(r.length===0)return"";let s=r.map(c=>{let d=n!=null&&String(c.id)===String(n),l=!d&&t.segmentIdForRoom(c.id)!=null,m="evcc-map-room-assign-chip";return d&&(m+=" evcc-map-room-assign-chip--linked"),l&&(m+=" evcc-map-room-assign-chip--taken"),`
        <button
          class="${m}"
          data-action="assign-segment-room"
          data-segment-id="${i}"
          data-room-id="${this.escapeHtml(String(c.id))}"
          ${l?"disabled":""}
          title="${l?this.t("map.assign_taken_segment"):d?this.t("map.assign_unlink_name",{name:this.escapeHtml(c.name)}):this.t("map.assign_link_to",{name:this.escapeHtml(c.name)})}"
        >${this.escapeHtml(c.name)}${d?" \u2713":""}</button>
      `}).join("");return`
      <div class="evcc-map-config-section">
        <div class="evcc-map-config-section-title">${this.t("map.link_to_room")}</div>
        <div class="evcc-map-room-assign-chips">${s}</div>
      </div>
    `}}function Xs(a){let o=String(a??""),e=2166136261;for(let n=0;n<o.length;n++)e^=o.charCodeAt(n),e=Math.imul(e,16777619)>>>0;let t=e%101,r=(e>>>13^e>>>7)%101;return`${t}% ${r}%`}function br(a){a._resolveSegmentFloorType=function(o){return et({floor_type:o?.floor_type??o?.floorType??"",carpet_type:o?.carpet_type??o?.carpetType??"",floor_material:o?.floor_material??o?.floorMaterial??""})},a._renderFloorTextureLayer=function(o){if(!(this.card?._state?.roomFloorTextureEnabled?.()??!0)&&!o?.forceFloorTexture)return"";let e=et({floor_type:o?.floorType??"",carpet_type:o?.carpetType??"",floor_material:o?.floorMaterial??o?.floor_material??""}),t=Se[e]??Se.default,r=t.opacityDefault??.85,i=`var(--evcc-floor-${String(e).replace(/_/g,"-")}-opacity-card,var(--evcc-floor-texture-opacity-card,${r}))`,s=Xs(o?.id??o?.name??e),c=t.layers.map(d=>{let l=`var(${d.colorToken},${d.colorDefault})`,m=`url(${d.url})`,u=`var(${d.opacityToken},${d.opacityDefault})`,_=`<span class="evcc-ftx-layer" data-role="${d.role}" style="background-color:${l};mask-image:${m};-webkit-mask-image:${m};mask-mode:luminance;-webkit-mask-source-type:luminance;--layer-opacity:${u}"></span>`;if(!d.blurToken&&!d.blurDefault)return _;let h=`var(${d.blurToken},${d.blurDefault??"0px"})`;return`<span class="evcc-ftx-blur" style="filter:blur(${h});-webkit-filter:blur(${h})">${_}</span>`}).join("");return`<div class="evcc-room-texture-layer" data-floor="${e}" style="--floor-opacity-card:${i};--floor-position-card:${s}">${c}</div>`},a._buildFloorTextureDefs=function(o){if(!(this.card?._state?.mapFloorTextureEnabled?.()??!0))return"";let e=new Set,t=[];for(let r of o){if(e.has(r))continue;e.add(r);let n=Mt(r);n&&t.push(`<pattern id="evcc-ftx-${r}" patternUnits="userSpaceOnUse" width="8" height="8"><image href="${n}" width="8" height="8" preserveAspectRatio="xMidYMid slice"/></pattern>`)}return t.length?`<defs>${t.join("")}</defs>`:""},a._renderFloorTexturePolygon=function(o,e){if(!(this.card?._state?.mapFloorTextureEnabled?.()??!0))return"";let t=o.polygon_pct;return!Array.isArray(t)||t.length<3||!Mt(e)?"":`<polygon class="evcc-map-texture-polygon" points="${t.map(([n,i])=>`${n},${i}`).join(" ")}" fill="url(#evcc-ftx-${e})" data-floor="${e}"/>`}}var ta=class{constructor(o,e){this.hass=o,this.config=e,this._migrateLegacyVacKeys?.()}sync(o,e){return this.hass=o,this.config=e,this._migrateLegacyVacKeys?.(),this}setLangResolver(o){return this._langResolver=typeof o=="function"?o:null,this}i18nLanguage(){if(this._langResolver){let o=this._langResolver();if(o)return String(o)}return Tt(this.hass,this.config)}};function yr(a){a._ensureConfirmationsState=function(){return this._confirmations||(this._confirmations={entries:new Map,renderTrigger:null}),this._confirmations},a.setConfirmationsRenderTrigger=function(o){this._ensureConfirmationsState().renderTrigger=typeof o=="function"?o:null},a.armConfirmation=function(o,e={}){if(!o)return;let t=this._ensureConfirmationsState(),r=Number.isFinite(e.ttl)?Math.max(0,e.ttl):5e3,n=Number.isFinite(e.grace)?Math.max(0,e.grace):700,i=t.entries.get(o);i?.timerId&&clearTimeout(i.timerId);let s=null;r>0&&(s=setTimeout(()=>{let c=t.entries.get(o);!c||c.timerId!==s||(t.entries.delete(o),t.renderTrigger?.())},r)),t.entries.set(o,{armedAt:Date.now(),ttl:r,grace:n,timerId:s})},a.disarmConfirmation=function(o){if(!o)return;let e=this._ensureConfirmationsState(),t=e.entries.get(o);t&&(t.timerId&&clearTimeout(t.timerId),e.entries.delete(o))},a.disarmAllConfirmations=function(){let o=this._ensureConfirmationsState();for(let e of o.entries.values())e.timerId&&clearTimeout(e.timerId);o.entries.clear()},a.disarmConfirmationsWithPrefix=function(o){if(!o)return;let e=this._ensureConfirmationsState();for(let t of[...e.entries.keys()])if(t.startsWith(o)){let r=e.entries.get(t);r?.timerId&&clearTimeout(r.timerId),e.entries.delete(t)}},a.firstArmedConfirmationKey=function(o){if(!o)return null;let e=this._ensureConfirmationsState();for(let t of e.entries.keys())if(t.startsWith(o))return t;return null},a.isConfirmationArmed=function(o){return o?this._ensureConfirmationsState().entries.has(o):!1},a.isConfirmationGuardActive=function(o){if(!o)return!1;let e=this._ensureConfirmationsState().entries.get(o);return e?Date.now()-e.armedAt<e.grace:!1}}var $="eufy_vacuum";var wr="clear_queue",Sr="add_queue_break",xr="remove_queue_break",kr="clear_queue_breaks",Er="set_queue_breaks",Rr="add_queue_zone";var Ar="get_start_status",Tr="start_selected_rooms",Mr="start_zone_clean",Cr="goto";var Ir="update_room_fields";var Lr="upload_map_image",Or="delete_map_image",Dr="analyze_map_image",$r="get_map_segments",Nr="adjust_map_segment",Fr="set_segmentation_mode",Pr="set_custom_segments",zr="create_custom_layout",Br="rename_custom_layout",jr="delete_custom_layout",Vr="set_active_custom_layout";var Hr="set_furnished_art_placement",Gr="set_furnished_render_mode",Ur="set_segment_room_link",Wr="set_companion_anchor",qr="set_live_map_rotation",Yr="set_stall_capture",Kr="acknowledge_map_frame",Zr="set_map_overlay_visibility",Xr="get_map_render_data",Qr="get_map_live_pose",Jr="set_hidden_regions";function ze(a){let o=String(a||"").split(".");return o.length>1?o[1]:o[0]}var Ct={dockEvents:a=>`sensor.${ze(a)}_dock_events`,themeState:a=>`sensor.${ze(a)}_theme_state`,profileSensor:a=>`sensor.${ze(a)}_available_profiles`,cleanOrderSensor:a=>`sensor.${ze(a)}_clean_order`,overrideOrderSwitch:a=>`switch.${ze(a)}_clean_order_override`,activeMap:a=>`sensor.${ze(a)}_active_map`,robotPositionXRaw:a=>`sensor.${ze(a)}_robot_position_x_raw`,robotPositionYRaw:a=>`sensor.${ze(a)}_robot_position_y_raw`},It=new Set(["unknown","unavailable",""]);function en(a,o,e=void 0){let t=e??(o?a?.states?.[o]:null)??null;if(!t)return"";if(typeof a?.formatEntityName=="function"){let r=String(a.formatEntityName(t)??"").trim();if(r)return r}return String(t.attributes?.friendly_name??"").trim()}function tn(a){a.entity=function(o){return o?this.hass?.states?.[o]??null:null},a.stateOf=function(o){return this.entity(o)?.state??null},a.attrsOf=function(o){return this.entity(o)?.attributes??{}},a.isValidState=function(o){return o==null?!1:!It.has(String(o))},a.hasEntity=function(o){let e=this.stateOf(o);return e!==null&&this.isValidState(e)},a.setupSubtab=function(){return this._setupSubtab==="system"?"system":"steps"},a.setSetupSubtab=function(o){this._setupSubtab=o==="system"?"system":"steps"},a.entityBindings=function(){let o=this.dashboardSnapshot?.()?.entity_bindings;return Array.isArray(o)?o:[]},a.vacuumEntityId=function(){return this.config?.vacuum_entity_id??null},a.vacuumObjectId=function(){return ze(this.vacuumEntityId())},a.resolvedEntity=function(o){let e=this.dashboardSnapshot?.()?.resolved_entities?.[o];return typeof e=="string"&&e?e:null},a.vacuumState=function(){let o=this.vacuumEntityId();return o?this.stateOf(o):null},a.vacuumStateLabel=function(){return this.dashboardLifecycle?.()?.vacuum_state_label??null},a.vacuumAttrs=function(){let o=this.vacuumEntityId();return o?this.attrsOf(o):{}},a.batteryLevel=function(){let o=this.vacuumAttrs()?.battery_level,e=Number(o);if(Number.isFinite(e))return e;let t=this.vacuumObjectId(),r=this.resolvedEntity("battery")||(t?`sensor.${t}_battery`:null);if(!r)return null;let n=this.stateOf(r);if(n==null||n===""||n==="unavailable"||n==="unknown")return null;let i=Number(n);return Number.isFinite(i)?i:null},a.isCharging=function(){let o=this.vacuumObjectId(),e=this.resolvedEntity("charging")||(o?`binary_sensor.${o}_charging`:null);return e?this.stateOf(e)==="on":!1},a.batteryState=function(){if(this.isCharging())return"charging";let o=this.batteryLevel();return o==null?"good":o<=15?"low":o<=25?"warn":o<=50?"mid":"good"},a.vacuumDisplayName=function(){let o=String(this.dashboardSnapshot?.()?.panel_title??"").trim();if(o)return o;let e=this.vacuumEntityId(),t=en(this.hass,e,this.entity(e));if(t)return t;let r=this.vacuumObjectId();return r?r.replace(/_/g," ").replace(/\b\w/g,n=>n.toUpperCase()):"Vacuum"},a.rawRobotPosition=function(){let o=this.vacuumEntityId();if(!o)return null;let e=Number(this.stateOf(Ct.robotPositionXRaw(o))),t=Number(this.stateOf(Ct.robotPositionYRaw(o)));return!Number.isFinite(e)||!Number.isFinite(t)?null:{x:Math.round(e),y:Math.round(t)}},a.attrOf=function(o,e,t=null){let n=this.attrsOf(o)?.[e];return n!==void 0?n:t}}function an(a){a._ensureLearningState=function(){return this._learning||(this._learning={estimate:null,reanchored:null,completedRooms:[],nextRoom:null,jobActive:!1,summary:null,dashboardSnapshot:null,incompleteRunLog:null,troubleRoomsLog:null,roomEstimates:{},roomEstimateMeta:{stats_stale:!1,stats_rebuilt_at:null,estimated_at:null,room_count:0,current_battery:null,map_id:null,vacuum_entity_id:null}}),Array.isArray(this._learning.completedRooms)||(this._learning.completedRooms=[]),(!this._learning.roomEstimates||typeof this._learning.roomEstimates!="object")&&(this._learning.roomEstimates={}),(!this._learning.roomEstimateMeta||typeof this._learning.roomEstimateMeta!="object")&&(this._learning.roomEstimateMeta={stats_stale:!1,stats_rebuilt_at:null,estimated_at:null,room_count:0,current_battery:null,map_id:null,vacuum_entity_id:null}),this._learning},a.clearLearningState=function(){this._learning={estimate:null,reanchored:null,completedRooms:[],nextRoom:null,jobActive:!1,summary:null,dashboardSnapshot:null,incompleteRunLog:null,troubleRoomsLog:null,roomEstimates:{},roomEstimateMeta:{stats_stale:!1,stats_rebuilt_at:null,estimated_at:null,room_count:0,current_battery:null,map_id:null,vacuum_entity_id:null}}},a.clearLearningJobContext=function(){let o=this._ensureLearningState();o.estimate=null,o.reanchored=null,o.completedRooms=[],o.nextRoom=null,o.jobActive=!1,o.summary=null},a.learningState=function(){return this._ensureLearningState()},a.dashboardSnapshot=function(){return this._ensureLearningState().dashboardSnapshot??null},a.dashboardLearningProcessing=function(){return this.dashboardSnapshot()?.learning_processing??null},a.mapSwitcher=function(){return this.dashboardSnapshot()?.map_switcher??null},a.dashboardJobProgress=function(){return this.dashboardSnapshot()?.job_progress??null},a.dashboardLiveQueue=function(){let o=this.dashboardJobProgress()?.live_queue;return!o||o.active!==!0||!Array.isArray(o.steps)||!o.steps.length?null:o},a.hasActiveJob=function(){return this.dashboardJobProgress()?.live_queue?.active===!0},a.isLiveQueueCollapsed=function(){return!!this._liveQueueCollapsed},a.toggleLiveQueueCollapsed=function(){this._liveQueueCollapsed=!this._liveQueueCollapsed},a.liveChargeStatus=function(){let o=this.dashboardJobProgress();if(!o?.charge_phase_active)return null;let e=t=>Number.isFinite(Number(t))?Number(t):null;return{targetPercent:e(o.charge_target_percent),etaMinutes:e(o.charge_eta_minutes),fromBattery:e(o.charge_from_battery),etaSource:o.charge_eta_source||null,currentBattery:e(o.current_battery)??e(this.batteryLevel?.())}},a.liveWaitStatus=function(){let o=this.dashboardJobProgress();if(!o?.wait_phase_active)return null;let e=Number(o.wait_minutes);return{minutes:Number.isFinite(e)?e:null,startedAt:o.wait_started_at||null}},a.liveZoneStatus=function(){let o=this.dashboardJobProgress();if(!o?.zone_phase_active)return null;let e=Array.isArray(o.zone_phase_names)?o.zone_phase_names.filter(Boolean):[],t=Number(o.zone_phase_eta_minutes);return{names:e,etaMinutes:Number.isFinite(t)?t:null,startedAt:o.zone_phase_started_at||null}},a.dashboardJobControl=function(){return this.dashboardSnapshot()?.job_control??null},a.dashboardStartStatus=function(){return this.dashboardSnapshot()?.start_status??null},a.dashboardLifecycle=function(){return this.dashboardSnapshot()?.lifecycle??null},a.dashboardUpkeep=function(){return this.dashboardSnapshot()?.upkeep??null},a.supportsBaseStation=function(){let o=this.dashboardSnapshot()?.supports_base_station;return o==null?!0:!!o},a.supportsZoneClean=function(){return!!this.dashboardSnapshot()?.supports_zone_clean},a.supportsGoto=function(){return!!this.dashboardSnapshot()?.supports_goto},a.zoneSettings=function(){let o=this.dashboardSnapshot()?.zone_settings;return Array.isArray(o)?o:[]},a.globalSettings=function(){let o=this.dashboardSnapshot()?.global_settings;return Array.isArray(o)?o:[]},a.globalSettingsPhases=function(){let o=this.dashboardSnapshot(),e=this.strictOrder?.()?"global_settings_phases_strict":"global_settings_phases",t=o?.[e];if(Array.isArray(t))return t;let r=o?.global_settings_phases;return Array.isArray(r)?r:[]},a.globalSettingsMode=function(){let o=this.dashboardSnapshot()?.global_settings_mode;return o==="on"||o==="off"?o:null},a.supportsEdgeMopping=function(){let o=this.dashboardSnapshot()?.supports_edge_mopping;return o==null?!0:!!o},a.supportsCleaningPath=function(){let o=this.dashboardSnapshot()?.supports_cleaning_path;return o==null?null:!!o},a.settingEntities=function(){return this.dashboardSnapshot()?.setting_entities??{}},a.cvAvailable=function(){let o=this.dashboardSnapshot()?.cv_available;return o==null?!0:!!o},a.cvMissing=function(){return this.dashboardSnapshot()?.cv_missing??[]},a.liveMapImageEntity=function(){return this.dashboardSnapshot()?.live_map_image_entity??null},a.dashboardAdapterVocabulary=function(){return this.dashboardSnapshot()?.adapter_vocabulary??null},a.adapterOptionsFor=function(o){let t=this.dashboardAdapterVocabulary()?.[`${o}_options`];return Array.isArray(t)?t:[]},a.isBrandDefaultSetting=function(o,e){let t=String(e??"").trim();if(!t)return!0;let r=this.dashboardSnapshot()?.room_setting_defaults?.[o];return r==null||String(r).trim()===""?!1:t.toLowerCase()===String(r).trim().toLowerCase()},a.adapterOptionValuesFor=function(o){return this.adapterOptionsFor(o).map(e=>e?.value).filter(Boolean)},a.adapterRangeFor=function(o){let t=this.dashboardAdapterVocabulary()?.[`${o}_range`];return t&&typeof t=="object"&&t.min!=null&&t.max!=null?t:null},a.dashboardStatusSummary=function(){return this.dashboardSnapshot()?.status_summary??null},a.dashboardAttentionSummary=function(){return this.dashboardSnapshot()?.attention_summary??null},a.dashboardPlannedJobEstimate=function(){return this.dashboardSnapshot()?.planned_job_estimate??null},a.dashboardPlannedWaterEstimate=function(){return this.dashboardPlannedJobEstimate()?.water_estimate??null},a.dashboardPlannedWaterRooms=function(){let o=this.dashboardPlannedWaterEstimate()?.rooms;return Array.isArray(o)?o:[]},a.dashboardPlannedWaterRoomForRoom=function(o,e=null){let t=o==null?null:String(o),r=e==null?null:String(e).trim().toLowerCase();return this.dashboardPlannedWaterRooms().find(n=>{let i=n?.room_id==null?null:String(n.room_id),s=n?.slug==null?null:String(n.slug).trim().toLowerCase();return!!(t!=null&&i===t||r&&s===r)})??null},a.dashboardPlannedJobEstimateAvailable=function(){return!!this.dashboardPlannedJobEstimate()?.available},a.dashboardPlannedJobEstimateZones=function(){let o=this.dashboardPlannedJobEstimate()?.zone_estimate?.zones;return Array.isArray(o)?o:[]},a.dashboardPlannedJobEstimateTotalMinutes=function(){let o=Number(this.dashboardPlannedJobEstimate()?.total_minutes);return Number.isFinite(o)?o:null},a.dashboardJobProgressTimeline=function(){let o=this.dashboardJobProgress()?.timeline;return Array.isArray(o)?o:[]},a._dashboardJobIsActive=function(){let o=this.dashboardJobProgress();if(!o||typeof o!="object")return!1;if(typeof o.terminal=="boolean")return!o.terminal;let e=String(o.status??"").trim().toLowerCase();return e?!["complete","completed","finished","idle","terminal","not_started","inactive"].includes(e):!1},a.incompleteRunLog=function(){return this._ensureLearningState().incompleteRunLog??null},a.hasIncompleteRunLog=function(){let o=this.incompleteRunLog();if(!o)return!1;let e=o.missed_room_ids;return Array.isArray(e)&&e.length>0},a.incompleteRunMissedRoomIds=function(){let o=this.incompleteRunLog()?.missed_room_ids;return Array.isArray(o)?o:[]},a.incompleteRunMissedRooms=function(){let o=this.incompleteRunLog()?.missed_rooms;return Array.isArray(o)?o:[]},a.setIncompleteRunLog=function(o){let e=this._ensureLearningState();e.incompleteRunLog=o??null},a.clearIncompleteRunLog=function(){let o=this._ensureLearningState();o.incompleteRunLog=null},a.troubleRoomsLog=function(){return this._ensureLearningState().troubleRoomsLog??null},a.hasTroubleRooms=function(){let o=this.troubleRoomsLog();if(!o||typeof o!="object")return!1;let e=o.rooms;return!e||typeof e!="object"?!1:Object.values(e).some(t=>t?.is_trouble===!0)},a.troubleRoomForRoom=function(o){let e=this.troubleRoomsLog();if(!e||typeof e!="object")return null;let t=e.rooms;if(!t||typeof t!="object")return null;let r=String(o);return t[r]??null},a.setTroubleRoomsLog=function(o){let e=this._ensureLearningState();e.troubleRoomsLog=o??null},a.clearTroubleRoomsLog=function(){let o=this._ensureLearningState();o.troubleRoomsLog=null},a.learningEstimate=function(){return this._ensureLearningState().estimate??this.dashboardPlannedJobEstimate()??null},a.learningReanchored=function(){return this._ensureLearningState().reanchored??null},a.learningCompletedRooms=function(){return[...this._ensureLearningState().completedRooms]},a.learningNextRoom=function(){return this._ensureLearningState().nextRoom??null},a.learningJobActive=function(){return this._dashboardJobIsActive()?!0:!!this._ensureLearningState().jobActive},a.learningSummary=function(){return this._ensureLearningState().summary??null},a.hasLearningSummary=function(){return!!this._ensureLearningState().summary},a.clearLearningSummary=function(){let o=this._ensureLearningState();o.summary=null},a.roomEstimates=function(){return this._ensureLearningState().roomEstimates??{}},a.roomEstimateMeta=function(){return this._ensureLearningState().roomEstimateMeta??{}},a.hasRoomEstimates=function(){return Object.keys(this.roomEstimates()).length>0},a.roomEstimateForRoom=function(o){let e=String(o),t=this.roomEstimates();for(let[r,n]of Object.entries(t))if(String(r)===e)return n??null;return null},a.roomEstimatesStatsStale=function(){return!!this.roomEstimateMeta().stats_stale},a.roomEstimatesStatsRebuiltAt=function(){return this.roomEstimateMeta().stats_rebuilt_at??null},a.roomEstimatesEstimatedAt=function(){return this.roomEstimateMeta().estimated_at??null},a.roomEstimateCount=function(){let o=Number(this.roomEstimateMeta().room_count);return Number.isFinite(o)?o:Object.keys(this.roomEstimates()).length},a.setLearningEstimate=function(o){let e=this._ensureLearningState();e.estimate=o??null},a.setDashboardSnapshot=function(o){let e=this._ensureLearningState();e.dashboardSnapshot=o??null},a.setLearningReanchored=function(o){let e=this._ensureLearningState();e.reanchored=o??null},a.setLearningNextRoom=function(o){let e=this._ensureLearningState();e.nextRoom=o??null},a.setLearningJobActive=function(o){let e=this._ensureLearningState();e.jobActive=!!o},a.setLearningCompletedRooms=function(o){let e=this._ensureLearningState();e.completedRooms=Array.isArray(o)?[...o]:[]},a.setRoomEstimates=function(o){let e=this._ensureLearningState(),t={};for(let r of o?.rooms??[])r?.room_id!=null&&(t[r.room_id]=r);e.roomEstimates=t,e.roomEstimateMeta={stats_stale:!!o?.stats_stale,stats_rebuilt_at:o?.stats_rebuilt_at??null,estimated_at:o?.estimated_at??null,room_count:Number(o?.room_count??Object.keys(t).length)||0,current_battery:o?.current_battery??null,map_id:o?.map_id??null,vacuum_entity_id:o?.vacuum_entity_id??null}},a.clearRoomEstimates=function(){let o=this._ensureLearningState();o.roomEstimates={},o.roomEstimateMeta={stats_stale:!1,stats_rebuilt_at:null,estimated_at:null,room_count:0,current_battery:null,map_id:null,vacuum_entity_id:null}},a.pushCompletedLearningRoom=function(o){let e=this._ensureLearningState();if(!o||o.room_id==null)return;let t=Number(o.actual_duration_minutes);Number.isFinite(t)&&e.completedRooms.push({room_id:o.room_id,actual_duration_minutes:t})},a.beginLearningJob=function(){let o=this._ensureLearningState();o.jobActive=!0,o.reanchored=o.estimate??null,o.completedRooms=[],o.nextRoom=null,o.summary=null},a.endLearningJob=function(o=null){let e=this._ensureLearningState(),t=e.estimate,r=e.reanchored??t,n=Array.isArray(e.completedRooms)?e.completedRooms:[],i=Number(o?.actual_cleaning_minutes??o?.duration_minutes),s=Number(o?.room_count),c=Number(r?.total_minutes??t?.total_minutes??0);t||r||n.length||o?e.summary={finished_at:new Date().toISOString(),total_minutes:Number.isFinite(i)&&i>0?i:c||0,rooms_completed:Number.isFinite(s)&&s>0?s:n.length,predicted_total_minutes:c||null,battery_warning:!!r?.battery_warning,final_payload:r??t??null}:e.summary=null,e.jobActive=!1,e.reanchored=null,e.completedRooms=[],e.nextRoom=null},a.hasLearningEstimate=function(){let o=this.learningEstimate();return!!o&&!o?.error},a.learningEstimateError=function(){return this.learningEstimate()?.error??null},a.learningEstimateErrorDetail=function(){return this.learningEstimate()?.error_detail??null},a.learningStatsStale=function(){return!!this.learningEstimate()?.stats_stale},a.learningBatteryWarning=function(){return!![this.dashboardJobProgress(),this.learningReanchored(),this.learningEstimate()].find(t=>t&&typeof t=="object"&&"battery_warning"in t)?.battery_warning},a.learningCanRenderEstimatePanel=function(){let o=this.learningEstimate();return!(!o||o.error)},a.learningTotalMinutes=function(){let o=Number(this.dashboardPlannedJobEstimateTotalMinutes()??this.learningEstimate()?.total_minutes);return Number.isFinite(o)?o:null},a.learningJobEtaAt=function(){return this.dashboardJobProgress()?.status_summary?.eta_at??this.dashboardPlannedJobEstimate()?.job_eta_at??this.learningEstimate()?.job_eta_at??null},a.learningConfidenceBreakpoint=function(){return this.dashboardPlannedJobEstimate()?.confidence_breakpoint??this.learningEstimate()?.confidence_breakpoint??null},a.learningRoomTimeline=function(){let o=this.dashboardJobProgressTimeline();if(o.length)return o;let e=this.dashboardPlannedJobEstimate()?.room_timeline;if(Array.isArray(e)&&e.length)return e;let t=this.learningReanchored()??this.learningEstimate();return Array.isArray(t?.room_timeline)?t.room_timeline:[]},a.learningRoomsCompletedCount=function(){let o=this.dashboardJobProgress()?.completed_room_ids;if(Array.isArray(o))return o.length;let e=this.learningReanchored(),t=Number(e?.rooms_completed);return Number.isFinite(t)?t:this._ensureLearningState().completedRooms.length},a.learningRoomsRemainingCount=function(){let o=this.dashboardJobProgress()?.remaining_room_ids;if(Array.isArray(o))return o.length;let e=this.learningReanchored(),t=Number(e?.rooms_remaining);return Number.isFinite(t)?t:this.learningRoomTimeline().filter(n=>!n?.completed).length},a.learningAllCompleted=function(){let o=this.dashboardJobProgress();if(o&&typeof o.terminal=="boolean")return o.terminal;let e=this.learningReanchored();if(typeof e?.all_completed=="boolean")return e.all_completed;let t=this.learningNextRoom();return!!(t&&Object.keys(t).length===0)},a.learningLiveBannerRoom=function(){let o=this.dashboardJobProgress()?.current_room_id;if(o!=null){let t=this.learningTimelineEntryForRoom(o);if(t)return t}let e=this.learningRoomTimeline().find(t=>!!t?.current);return e||this.learningNextRoom()},a.learningTimelineEntryForRoom=function(o){let e=String(o);return this.learningRoomTimeline().find(t=>String(t?.room_id)===e)??null}}function on(a,o,e,t=.004){let r=Number(a),n=Number(o);if(!Number.isFinite(r)||!Number.isFinite(n))return 0;let i=(Number(e)||0)*Math.PI/180,s=r*Math.cos(i)-n*Math.sin(i);return Math.abs(s)<(Number(t)||0)?0:s>0?1:-1}function rn(a,o,e=2){let t=a&&(a.committed===-1||a.committed===1)?a.committed:1;if(o===0||o===t)return{committed:t,cand:0,count:0};let r=(a&&a.cand===o,o),n=(a&&a.cand===o?a.count:0)+1;return n>=(e||1)?{committed:o,cand:0,count:0}:{committed:t,cand:r,count:n}}function nn(a,o,e,t={}){let r=Number.isFinite(t.max)?t.max:600,n=Array.isArray(a)?a:null;if(!Array.isArray(o)||o.length!==2||e)return n;n=n||[];let i=n[n.length-1];return(!i||i[0]!==o[0]||i[1]!==o[1])&&(n.push([o[0],o[1]]),n.length>r&&n.shift()),n}var sn=32,Qs=600;function cn(a){a._mapViewActive=null,a._mapSegmentsData=null,a._selectedSegmentIds=null,a._mapViewStorageKey=function(){return`evcc_map_view_active_${this.vacuumObjectId()||""}`},a._migrateLegacyVacKeys=function(){if(this._legacyVacKeysMigrated)return;let e=this.vacuumObjectId?.();if(!e)return;this._legacyVacKeysMigrated=!0;let t=(n,i)=>{try{if(n!==i&&localStorage.getItem(i)===null){let s=localStorage.getItem(n);s!==null&&localStorage.setItem(i,s)}}catch{}},r=["evcc_map_view_active_","evcc_va_render_","evcc_map_labels_","evcc_animal_","evcc_animal_scale_","evcc_animal_on_","evcc_animal_follow_","evcc_map_xform_panel_","evcc_map_xform_card_","evcc_mascot_bar_collapsed_","evcc_floor_tex_map_","evcc_floor_tex_rooms_"];for(let n of r)t(n,n+e);try{let n="evcc_map_room_names_",i=[];for(let s=0;s<localStorage.length;s++){let c=localStorage.key(s);c&&c.startsWith(n+"_")&&i.push(c)}for(let s of i)t(s,n+e+s.slice(n.length))}catch{}},a.isMapViewActive=function(){if(this._mapViewActive===null){let e=localStorage.getItem(this._mapViewStorageKey());this._mapViewActive=e==="true"}return this._mapViewActive},a.setMapViewActive=function(e){this._mapViewActive=!!e;try{localStorage.setItem(this._mapViewStorageKey(),String(this._mapViewActive))}catch{}},a.toggleMapView=function(){this.setMapViewActive(!this.isMapViewActive())},a._stallCaptureOverlay=null,a.stallCaptureEnabled=function(){let e=!!this.dashboardSnapshot()?.stall_capture_enabled;return this._stallCaptureOverlay!==null?this._stallCaptureOverlay===e?(this._stallCaptureOverlay=null,e):this._stallCaptureOverlay:e},a.setStallCaptureOptimistic=function(e){this._stallCaptureOverlay=!!e},a.clearStallCaptureOptimistic=function(){this._stallCaptureOverlay=null},a._mapRotationOverlay=null,a._normRotation=function(e){return(Math.round(Number(e)/90)*90%360+360)%360},a.mapRotation=function(){let e=this._normRotation(this.dashboardSnapshot()?.live_map_rotation??0);return this._mapRotationOverlay!=null?this._mapRotationOverlay===e?(this._mapRotationOverlay=null,e):this._mapRotationOverlay:e},a.setMapRotationOptimistic=function(e){this._mapRotationOverlay=this._normRotation(e)},a.effectiveMapRotation=function(){if(this.isVaRenderActive?.())return this.mapRotation?.()??0;let e=!!this.liveMapImageEntity?.(),t=!!(this.useVaRender?.()&&this.supportsVaRender?.());return e&&!t?this.mapRotation?.()??0:0},a.unrotatePct=function(e,t,r){switch(this._normRotation(r)){case 90:return[t,100-e];case 180:return[100-e,100-t];case 270:return[100-t,e];default:return[e,t]}},a._mascotDwellState=null,a._mascotDwellThreshold=3,a.mascotDwelledRoomId=function(){let e=this._mascotDwellState||(this._mascotDwellState={observed:null,count:0,committed:null}),t=this._resolveRoomIdByName(this.dashboardLifecycle?.()?.active_cleaning_target);if(t==null){let r=this.mapOverlayData?.()??this.mapStateSource?.();t=this._resolveManagedRoomId(r?.current_room)}return t==null?(e.observed=null,e.count=0,e.committed):(t===e.observed?e.count+=1:(e.observed=t,e.count=1),e.count>=this._mascotDwellThreshold&&(e.committed=t),e.committed)},a._resolveRoomIdByName=function(e){let t=n=>String(n??"").trim().toLowerCase().replace(/[\s_]+/g," "),r=t(e);if(!r||["unknown","unavailable","none","null"].includes(r))return null;for(let n of this.getRoomsForActiveMap?.()??[])if(n?.slug!=null&&t(n.slug)===r||n?.name!=null&&t(n.name)===r)return n.id;return null},a._resolveManagedRoomId=function(e){if(e==null)return null;for(let t of this.getRoomsForActiveMap?.()??[])if(t?.id!=null&&String(t.id)===String(e))return t.id;return null},a.mapSegmentsData=function(){return this._mapSegmentsData},a.setMapSegmentsData=function(e){let t=this._mapSegmentsData?.map_id,r=`${t??""}:${this._mapSegmentsData?.active_custom_layout_id??""}`,n=`${e?.map_id??""}:${e?.active_custom_layout_id??""}`;if(this._mapSegmentsData=e,this._hiddenRegionsOverlay=null,this._areaLabelOverlay=null,r!==n){if(this._segmentRoomOverlay=null,this._dotAnchorOverlay=null,this._mapAnchorMode=!1,this._hideDrawMode=!1,this._composeDraft=null,this._composeSelectedId=null,this._composeMergeFrom=null,this._composeLoadedFor=null,this._zoneDrawMode=!1,this._zoneDrafts=[],this._zoneSettingsDraft=null,this._gotoMode=!1,this._mascotDwellState=null,this._furnishedArtDraft=null,this._furnishedArtDraftKey=null,this._floorFitDrafts=null,this._floorRotDrafts=null,this._floorPlacementRoomId=null,this._furnishedModeOverlay=null,e?.map_id!==t){let i=e?.map_id;i!=null&&this._xformMapId!=null&&this._xformMapId!==i&&this.resetMapTransform(),i!=null&&(this._xformMapId=i),this._mapRotationOverlay=null}}else this._segmentRoomOverlay=null,this._dotAnchorOverlay=null,this._furnishedModeOverlay=null},a.mapSegments=function(){return this._mapSegmentsData?.segments??[]},a.segmentationMode=function(){return this._mapSegmentsData?.segmentation_mode??"cv"},a.customLayouts=function(){return this._mapSegmentsData?.custom_layouts??[]},a.activeCustomLayoutId=function(){return this._mapSegmentsData?.active_custom_layout_id??null},a.activeCustomLayout=function(){let e=this.activeCustomLayoutId();return e==null?null:(this.customLayouts()||[]).find(t=>String(t.id)===String(e))??null},a._layoutEditor=null,a._ensureLayoutEditor=function(){return this._layoutEditor||(this._layoutEditor={open:!1,mode:"new",name:""}),this._layoutEditor},a.isLayoutEditorOpen=function(){return this._ensureLayoutEditor().open===!0},a.layoutEditorMode=function(){return this._ensureLayoutEditor().mode},a.layoutDraftName=function(){return this._ensureLayoutEditor().name},a.setLayoutDraftName=function(e){this._ensureLayoutEditor().name=String(e??"")},a.openNewLayoutEditor=function(){this._layoutEditor={open:!0,mode:"new",name:""}},a.openRenameLayoutEditor=function(){this._layoutEditor={open:!0,mode:"rename",name:this.activeCustomLayout()?.name??""}},a.closeLayoutEditor=function(){this._layoutEditor={open:!1,mode:"new",name:""}},a.mapImageUrl=function(){let e=this._mapSegmentsData?.image_variants??{};if(this.segmentationMode()==="custom"){if(this.activeCustomLayout()?.backdrop_source==="live")return this._liveMapImageUrl();let t=this.activeCustomLayout()?.backdrop_variant||"custom",r=e[t];return r?r.browser_url??null:t!=="custom"?this._liveMapImageUrl():(e.dark??e.default??e.light)?.browser_url??this._liveMapImageUrl()}return(e.dark??e.default??e.light)?.browser_url??this._liveMapImageUrl()},a._liveMapTick=0,a.bumpLiveMapTick=function(){this._liveMapTick=(this._liveMapTick||0)+1},a._liveMapImageUrl=function(){let e=this.liveMapImageEntity?.();if(!e)return null;let t=this.entity?.(e),r=t?.attributes?.entity_picture??null;if(!r)return null;let n=t?.last_updated?Date.parse(t.last_updated):0;return e.startsWith("camera.")&&(n+=this._liveMapTick||0),n?r+(r.includes("?")?"&":"?")+"_="+n:r},a.isLiveBackdropActive=function(){if(this.segmentationMode()!=="custom")return!1;if(this.activeCustomLayout()?.backdrop_source==="live")return!!this._liveMapImageUrl();let e=this._mapSegmentsData?.image_variants??{},t=this.activeCustomLayout()?.backdrop_variant||"custom";return e[t]?!1:!!this._liveMapImageUrl()},a.furnishedRender=function(){return this.dashboardSnapshot?.()?.furnished_render??null},a.furnishedHomeArtUrl=function(){if(this.segmentationMode?.()==="custom"){let t=this.activeCustomLayout?.()?.home_art?.art_variant;if(t){let n=(this._mapSegmentsData?.image_variants??{})[t]?.browser_url;if(n)return n}}return this.furnishedRender()?.home_art?.art_url||null},a.furnishedHomeArtTransform=function(){if(this.segmentationMode?.()==="custom"){let t=this.activeCustomLayout?.()?.home_art?.art_placement_transform;if(t&&typeof t=="object")return t}let e=this.furnishedRender()?.home_art?.transform;return e&&typeof e=="object"?e:null},a.furnishedRenderMode=function(){if(this._furnishedModeOverlay!=null)return this._furnishedModeOverlay;let e=null;return this.segmentationMode?.()==="custom"&&(e=this.activeCustomLayout?.()?.render_mode??null),e==null&&(e=this.furnishedRender()?.render_mode??null),e==="art"||e==="blend"||e==="live"?e:"live"},a._furnishedModeOverlay=null,a.setFurnishedRenderModeOptimistic=function(e){this._furnishedModeOverlay=e==="art"||e==="blend"||e==="live"?e:null},a.clearFurnishedRenderModeOptimistic=function(){this._furnishedModeOverlay=null},a._furnishedArtDraft=null,a._furnishedArtDraftKey=null,a.furnishedArtTransform=function(){if(this._furnishedArtDraft)return this._furnishedArtDraft;let e=this.furnishedHomeArtTransform();return{tx:Number(e?.tx??0),ty:Number(e?.ty??0),scale:Number(e?.scale??1),rotation:Number(e?.rotation??0)}},a.ensureFurnishedArtDraft=function(){let e=`${this._mapSegmentsData?.map_id??""}:${this.activeCustomLayoutId?.()??""}`;if(this._furnishedArtDraft&&this._furnishedArtDraftKey===e)return this._furnishedArtDraft;let t=this.furnishedArtTransform();return this._furnishedArtDraft={tx:t.tx,ty:t.ty,scale:t.scale,rotation:t.rotation},this._furnishedArtDraftKey=e,this._furnishedArtDraft},a.clearFurnishedArtDraft=function(){this._furnishedArtDraft=null,this._furnishedArtDraftKey=null},a.setFurnishedArtOffset=function(e,t){let r=this.ensureFurnishedArtDraft();return r.tx=Number(e)||0,r.ty=Number(t)||0,r},a.scaleFurnishedArt=function(e){let t=this.ensureFurnishedArtDraft();return t.scale=Math.max(.05,Math.min(20,(Number(t.scale)||1)*(Number(e)||1))),t},a.rotateFurnishedArt=function(e){let t=this.ensureFurnishedArtDraft(),r=(((Number(t.rotation)||0)+(Number(e)||0))%360+360)%360;return t.rotation=Math.round(r*1e4)/1e4,t},a.setFurnishedArtRotationAbsolute=function(e){let t=this.ensureFurnishedArtDraft(),r=((Number(e)||0)%360+360)%360;return t.rotation=Math.round(r*1e4)/1e4,t},a.nudgeFurnishedArt=function(e,t){let r=this.ensureFurnishedArtDraft();return r.tx=(Number(r.tx)||0)+(Number(e)||0),r.ty=(Number(r.ty)||0)+(Number(t)||0),r},a.isFurnishedLayoutActive=function(){return this.segmentationMode?.()==="custom"&&this.activeCustomLayout?.()?.backdrop_source==="live"&&!!this._liveMapImageUrl?.()},a._composeDraft=null,a._composeSelectedId=null,a._composeNextId=1,a.composeDraft=function(){return this._composeDraft===null&&(this._composeDraft=[]),this._composeDraft},a.composeSelectedId=function(){return this._composeSelectedId},a.selectComposeShape=function(e){this._composeSelectedId=e??null},a.addComposeShape=function(e){let t=new Set(this.composeDraft().map(s=>s.id)),r;do r=`draft_${this._composeNextId++}`;while(t.has(r));let n=this.composeDraft().length%6*5,i=e==="circle"?{id:r,type:"circle",cx:28+n,cy:28+n,r:14}:{id:r,type:"rect",x:22+n,y:22+n,w:28,h:22,angle:0};return this.composeDraft().push(i),this._composeSelectedId=r,i},a._ZONE_MAX=10,a._zoneDrawMode=!1,a._zoneDrafts=null,a._zoneDrawPurpose="clean",a.zoneDrawMode=function(){return this._zoneDrawMode},a.zoneDrawPurpose=function(){return this._zoneDrawPurpose},a.zoneDrafts=function(){return this._zoneDrafts===null&&(this._zoneDrafts=[]),this._zoneDrafts},a.zoneCount=function(){return this.zoneDrafts().length},a.zoneMax=function(){let e=this.dashboardSnapshot?.()?.zone_max;return typeof e=="number"&&e>0?e:this._ZONE_MAX},a.zoneAtCap=function(){return this.zoneCount()>=this.zoneMax()},a.setZoneDrawMode=function(e,t="clean"){this._zoneDrawMode=!!e,this._zoneDrawPurpose=this._zoneDrawMode&&t==="save"?"save":"clean",this._zoneDrawMode||(this._zoneDrafts=[])},a.addZoneDraft=function(e){if(!e)return!1;let t=this.zoneDrafts();return t.length>=this.zoneMax()?!1:(t.push({x:e.x,y:e.y,w:e.w,h:e.h}),!0)},a.removeZoneDraft=function(e){let t=this.zoneDrafts();e>=0&&e<t.length&&t.splice(e,1)},a.clearZoneDrafts=function(){this._zoneDrafts=[]},a._gotoMode=!1,a.gotoMode=function(){return this._gotoMode},a.setGotoMode=function(e){this._gotoMode=!!e},a.gotoPointToNormalized=function(e,t,r){if(!r)return null;let n=this.effectiveMapRotation?.()??0,[i,s]=this.unrotatePct(e,t,n),c=r.width,d=r.height;if(!(c>0)||!(d>0))return null;let l=c>=d?100:100*c/d,m=d>=c?100:100*d/c,u=(100-l)/2,_=(100-m)/2,h=f=>Math.min(Math.max(f,0),1);return[h((i-u)/l),h((s-_)/m)]},a._zoneSettingsDraft=null,a.zoneSettingValue=function(e,t){let r=this._zoneSettingsDraft;return r&&r[e]!=null?r[e]:t},a.setZoneSetting=function(e,t){this._zoneSettingsDraft||(this._zoneSettingsDraft={}),this._zoneSettingsDraft[e]=t},a.zoneSettingsPayload=function(){let e={};for(let t of this.zoneSettings?.()??[]){if(!t||!t.key)continue;let r=this.zoneSettingValue(t.key,t.default);r!=null&&r!==""&&(e[t.key]=r)}return e},a.globalAxisSeed=function(e){if(e)return e.current!=null&&e.current!==""?e.current:e.default},a._globalSettingsDraft=null,a.globalSettingValue=function(e,t){let r=this._globalSettingsDraft;return r&&r[e]!=null?r[e]:t},a.setGlobalSetting=function(e,t){this._globalSettingsDraft||(this._globalSettingsDraft={}),this._globalSettingsDraft[e]=t},a.globalSettingsPayload=function(){let e={};if(this.globalSettingsMode?.()!=="off")return e;for(let t of this.globalSettings?.()??[]){if(!t||!t.key)continue;let r=this.globalSettingValue(t.key,this.globalAxisSeed(t));r!=null&&r!==""&&(e[t.key]=r)}return e},a._globalPhaseDraft=null,a._globalPhaseDraftFor=0,a.globalPhaseSettingValue=function(e,t,r){let n=this._globalPhaseDraft,i=n&&n[String(e)];return i&&i[t]!=null?i[t]:r},a.setGlobalPhaseSetting=function(e,t,r){this._globalPhaseDraft||(this._globalPhaseDraft={});let n=String(e);this._globalPhaseDraft[n]||(this._globalPhaseDraft[n]={}),this._globalPhaseDraft[n][t]=r},a.syncGlobalPhaseDraft=function(){let e=(this.globalSettingsPhases?.()??[]).length;return e!==this._globalPhaseDraftFor&&(this._globalPhaseDraft=null,this._globalPhaseDraftFor=e),e},a.globalSettingsByPhasePayload=function(){let e={};if(this.globalSettingsMode?.()!=="off")return e;let t=this._globalPhaseDraft;if(!t)return e;let r=this.globalSettingsPhases?.()??[];for(let n of r){let i=String(n?.index),s=t[i];if(!s)continue;let c={};for(let d of this.globalSettings?.()??[]){if(!d||!d.key)continue;let l=s[d.key];l==null||l===""||l!==this.globalSettingValue(d.key,this.globalAxisSeed(d))&&(c[d.key]=l)}Object.keys(c).length&&(e[i]=c)}return e},a._rectToNormalized=function(e,t){if(!e||!t)return null;let r=t.width,n=t.height;if(!(r>0)||!(n>0))return null;let i=r>=n?100:100*r/n,s=n>=r?100:100*n/r,c=(100-i)/2,d=(100-s)/2,l=k=>Math.min(Math.max(k,0),1),m=(k,x)=>[l((k-c)/i),l((x-d)/s)],[u,_]=m(Math.min(e.x,e.x+e.w),Math.min(e.y,e.y+e.h)),[h,f]=m(Math.max(e.x,e.x+e.w),Math.max(e.y,e.y+e.h)),v=Math.min(u,h),b=Math.min(_,f),y=Math.max(u,h),w=Math.max(_,f),S=.01;return y-v<S||w-b<S?null:[v,b,y,w]},a._unrotateRectPct=function(e,t){if(!e)return e;let[r,n]=this.unrotatePct(e.x,e.y,t),[i,s]=this.unrotatePct(e.x+e.w,e.y+e.h,t);return{x:Math.min(r,i),y:Math.min(n,s),w:Math.abs(i-r),h:Math.abs(s-n)}},a.zoneDraftsToNormalizedRects=function(e){let t=this.effectiveMapRotation?.()??0;return this.zoneDrafts().map(r=>this._rectToNormalized(this._unrotateRectPct(r,t),e)).filter(Boolean)},a.canDrawZone=function(){return(this.supportsZoneClean?.()??!1)&&((this.isLiveBackdropActive?.()??!1)||(this.isVaRenderActive?.()??!1))&&!this.frameUngrounded()},a.frameUngrounded=function(){return!!this.mapSwitcher?.()?.frame_ungrounded},a.zoneDrawSuppressedBySwitch=function(){return(this.supportsZoneClean?.()??!1)&&((this.isLiveBackdropActive?.()??!1)||(this.isVaRenderActive?.()??!1))&&this.frameUngrounded()},a.setMapSwitchPending=function(e){this._mapSwitchPending=e||null,this._mapSwitchPendingAt=e?Date.now():0},a.mapSwitchPending=function(){return this._mapSwitchPending==null?null:this.mapSwitcher?.()?.current===this._mapSwitchPending||Date.now()-(this._mapSwitchPendingAt||0)>8e3?(this._mapSwitchPending=null,this._mapSwitchPendingAt=0,null):this._mapSwitchPending},a._hideDrawMode=!1,a.hideDrawMode=function(){return this._hideDrawMode},a.setHideDrawMode=function(e){this._hideDrawMode=!!e},a._hiddenRegionsOverlay=null,a.hiddenRegions=function(){if(Array.isArray(this._hiddenRegionsOverlay))return this._hiddenRegionsOverlay;let e=this.mapSegmentsData?.()?.hidden_regions,t=Array.isArray(e)&&e.length?e:this.dashboardSnapshot?.()?.hidden_regions;return Array.isArray(t)?t:[]},a.setHiddenRegionsOptimistic=function(e){this._hiddenRegionsOverlay=Array.isArray(e)?e:[]},a.clearHiddenRegionsOptimistic=function(){this._hiddenRegionsOverlay=null},a.canDrawHideArea=function(){return(this.overlaysAligned?.()??!1)&&!!this.mapImageSize?.()&&(this.effectiveMapRotation?.()??0)===0},a.areaLabelAnchor=function(e){let t=this._labelAnchor("area",e);return t?{pct_x:t.x,pct_y:t.y}:null},a._labelAnchors={},a._labelAnchorSeeded={},a._labelStorageKey=function(e){return`${e==="area"?"evcc_map_room_areas":"evcc_map_room_names"}_${this.vacuumObjectId()||""}_${this.activeMapId?.()??"main"}`},a._loadLabelAnchors=function(e){let t=this._labelStorageKey(e);if(this._labelAnchors[t])return this._labelAnchors[t];let r=null;try{let s=localStorage.getItem(t);r=s?JSON.parse(s):null}catch{}let n=r&&typeof r=="object"?r:{},i=this._labelAnchorSeeded[t];if(e==="area"&&!i)try{i=localStorage.getItem(`${t}__seeded`)==="1"}catch{}if(e==="area"&&!i){this._labelAnchorSeeded[t]=!0;try{localStorage.setItem(`${t}__seeded`,"1")}catch{}let s=this.mapSegmentsData?.()?.area_label_anchors??this.dashboardSnapshot?.()?.area_label_anchors;if(s&&typeof s=="object"){let c=!1;for(let[d,l]of Object.entries(s)){if(n[d])continue;let m=Number(l?.pct_x),u=Number(l?.pct_y);!Number.isFinite(m)||!Number.isFinite(u)||(n[d]={x:m,y:u},c=!0)}if(c)try{localStorage.setItem(t,JSON.stringify(n))}catch{}}}return this._labelAnchors[t]=n,n},a._labelAnchor=function(e,t){let r=this._loadLabelAnchors(e)[String(t)];return r&&Number.isFinite(r.x)&&Number.isFinite(r.y)?r:null},a._setLabelAnchor=function(e,t,r,n){let i=this._loadLabelAnchors(e);i[String(t)]={x:r,y:n};try{localStorage.setItem(this._labelStorageKey(e),JSON.stringify(i))}catch{}},a._clearLabelAnchor=function(e,t){let r=this._loadLabelAnchors(e);delete r[String(t)];try{localStorage.setItem(this._labelStorageKey(e),JSON.stringify(r))}catch{}},a.roomNameAnchor=function(e){return this._labelAnchor("name",e)},a.setRoomNameAnchorLocal=function(e,t,r){this._setLabelAnchor("name",e,t,r)},a.clearRoomNameAnchor=function(e){this._clearLabelAnchor("name",e)},a.setAreaLabelAnchorLocal=function(e,t,r){this._setLabelAnchor("area",e,t,r)},a.clearAreaLabelAnchor=function(e){this._clearLabelAnchor("area",e)},a._OVERLAY_VIS_DEFAULTS={room_labels:!0,room_area:!0,current_room:!0,robot:!0,dock:!0,no_go:!1,no_mop:!1,walls:!1,zones:!1,path:!1,obstacles:!1,hidden_regions:!0},a.mapStateSource=function(){return this.dashboardSnapshot?.()?.map_state_source??null},a.isMapStale=function(){return this.mapStateSource()?.stale===!0},a.mapStaleSince=function(){return this.isMapStale()?this.mapStateSource()?.stale_since??null:null},a._roomRasterBin=function(e){if(this._roomRasterCache&&this._roomRasterCache.version===e.version)return this._roomRasterCache.bin;let t=null;try{t=atob(e.room_pixels||"")}catch{t=null}return this._roomRasterCache={version:e.version,bin:t},t},a.roomIdAtContentPct=function(e,t,r){if(!r||!r.present||!r.room_pixels)return null;let n=r.width|0,i=r.height|0;if(!(n>0&&i>0))return null;let s=this.mapImageSize?.(),c=Array.isArray(s)&&s[0]>0&&s[1]>0?s[0]:n,d=Array.isArray(s)&&s[0]>0&&s[1]>0?s[1]:i,l=c>=d?100:100*c/d,m=d>=c?100:100*d/c,u=(100-l)/2,_=(100-m)/2,h=(e-u)/l,f=(t-_)/m;if(h<0||h>1||f<0||f>1)return null;let v=r.flip_y!==!1,b=Math.min(n-1,Math.max(0,Math.floor(h*n))),y=v?i-1-f*i:f*i,w=Math.min(i-1,Math.max(0,Math.floor(y))),S=this._roomRasterBin(r);if(!S)return null;let k=r.ro_width|0,x=r.ro_height|0,M=b-(r.ro_dx|0),F=w-(r.ro_dy|0);if(M<0||M>=k||F<0||F>=x)return null;let N=F*k+M;if(N<0||N>=S.length)return null;let I=S.charCodeAt(N)>>(r.rid_shift|0),G=r.catch_all_rid|0;return I>0&&I<G?I:null},a.deviceRoomIdAtContentPct=function(e,t){let r=this.mapOverlayData?.()??this.mapStateSource?.();if(!r||!r.present||!Array.isArray(r.rooms))return null;let n=this.mapImageSize?.();if(!(Array.isArray(n)&&n[0]>0&&n[1]>0))return null;let i=n[0],s=n[1],c=i>=s?100:100*i/s,d=s>=i?100:100*s/i,l=(e-(100-c)/2)/c,m=(t-(100-d)/2)/d;if(l<0||l>1||m<0||m>1)return null;let u=null,_=1/0;for(let h of r.rooms){let f=h?.bbox;if(!(!Array.isArray(f)||f.length!==4)&&l>=f[0]&&l<=f[2]&&m>=f[1]&&m<=f[3]){let v=(f[2]-f[0])*(f[3]-f[1]);v<_&&(_=v,u=h.number)}}return u},a._livePose=null,a._mascotFacing={committed:1,cand:0,count:0},a._mascotPrevAnchor=null,a._liveTrail=null,a.setLivePose=function(e){let t=e&&e.present?e:null,r=t&&Array.isArray(t.robot_anchor)&&t.robot_anchor.length===2?t.robot_anchor:null;if(r&&this._mascotPrevAnchor){let n=on(r[0]-this._mascotPrevAnchor[0],r[1]-this._mascotPrevAnchor[1],this.effectiveMapRotation?.()??0);this._mascotFacing=rn(this._mascotFacing,n)}this._liveTrail=nn(this._liveTrail,r,!!(t&&t.robot_docked),{max:Qs}),this._mascotPrevAnchor=r,this._livePose=t},a.livePose=function(){return this._livePose},a.mascotFacing=function(){return this._mascotFacing?.committed??1},a.liveTrail=function(){return Array.isArray(this._liveTrail)&&this._liveTrail.length>=2?this._liveTrail:null},a.resetLiveTrail=function(){this._liveTrail=null},a.mapOverlayData=function(){let e=this.mapStateSource(),t=this._livePose;if(!e||!e.present||!t||!t.present)return e;let r={...e};delete r.current_room,delete r.path,Array.isArray(t.robot_anchor)&&(r.robot_anchor=t.robot_anchor),Array.isArray(t.dock_anchor)&&(r.dock_anchor=t.dock_anchor),t.current_room!=null&&(r.current_room=t.current_room),t.robot_heading!=null&&(r.robot_heading=t.robot_heading),Array.isArray(t.path)&&(r.path=t.path),r.robot_docked=!!t.robot_docked;let n=this.liveTrail();return n&&(r.path=n),r},a.mapImageSize=function(){let e=this.mapStateSource()?.image_size;return Array.isArray(e)&&e.length===2&&e[0]>0&&e[1]>0?e:null},a._overlayVisOverlay=null,a.mapOverlayVisibility=function(){let e=this.dashboardSnapshot?.()?.map_overlay_visibility??{},t={...this._OVERLAY_VIS_DEFAULTS,...e};if(this._overlayVisOverlay){for(let[r,n]of Object.entries(this._overlayVisOverlay))e[r]===n?delete this._overlayVisOverlay[r]:t[r]=n;Object.keys(this._overlayVisOverlay).length===0&&(this._overlayVisOverlay=null)}return t},a.isOverlayVisible=function(e){return!!this.mapOverlayVisibility()[e]},a.setOverlayVisibilityOptimistic=function(e,t){this._overlayVisOverlay||(this._overlayVisOverlay={}),this._overlayVisOverlay[e]=!!t},a.clearOverlayVisibilityOptimistic=function(e){this._overlayVisOverlay&&(delete this._overlayVisOverlay[e],Object.keys(this._overlayVisOverlay).length===0&&(this._overlayVisOverlay=null))},a.isLiveImageDisplayed=function(){if(!this._liveMapImageUrl?.())return!1;let e=this._mapSegmentsData?.image_variants??{},t=!!(e.dark||e.default||e.light);if(this.segmentationMode?.()==="custom"){if(this.activeCustomLayout?.()?.backdrop_source==="live")return!0;let r=this.activeCustomLayout?.()?.backdrop_variant||"custom";return e[r]?!1:r!=="custom"?!0:!t}return!t},a.supportsVaRender=function(){return!!this.dashboardSnapshot?.()?.supports_va_render},a.embeddedInCard=function(){return this._mapCtx==="card"},a._useVaRender=null,a._useVaRenderKey=function(){return`evcc_va_render_${this.vacuumObjectId()||""}`},a.useVaRender=function(){if(this._useVaRender===null)try{this._useVaRender=localStorage.getItem(this._useVaRenderKey())==="1"}catch{this._useVaRender=!1}return this._useVaRender},a.setUseVaRender=function(e){this._useVaRender=!!e,e&&(this._mapRenderData=null);try{localStorage.setItem(this._useVaRenderKey(),e?"1":"0")}catch{}},a.toggleUseVaRender=function(){this.setUseVaRender(!this.useVaRender())},a._mapRenderData=null,a.mapRenderData=function(){return this._mapRenderData},a.setMapRenderData=function(e){this._mapRenderData=e&&typeof e=="object"?e:null},a.mapRenderVersion=function(){return this._mapRenderData?.version??null},a.isVaRenderActive=function(){return this.useVaRender()&&this.supportsVaRender()&&!!this.mapRenderData()?.present},a._useFloorTexture=null,a._useFloorTextureKey=function(){return`evcc_floor_texture_${this.vacuumObjectId()||""}`},a.useFloorTexture=function(){if(this._useFloorTexture===null)try{this._useFloorTexture=localStorage.getItem(this._useFloorTextureKey())==="1"}catch{this._useFloorTexture=!1}return this._useFloorTexture},a.setUseFloorTexture=function(e){this._useFloorTexture=!!e;try{localStorage.setItem(this._useFloorTextureKey(),e?"1":"0")}catch{}},a.toggleUseFloorTexture=function(){this.setUseFloorTexture(!this.useFloorTexture())},a.isFloorRenderActive=function(){return this.isVaRenderActive()&&this.useFloorTexture()},a.overlaysAligned=function(){return(this.isLiveImageDisplayed?.()??!1)||this.isVaRenderActive()},a.updateComposeShape=function(e,t){let r=this.composeDraft().find(n=>n.id===e);r&&Object.assign(r,t)},a.deleteComposeShape=function(e){this._composeDraft=this.composeDraft().filter(t=>t.id!==e),this._composeSelectedId===e&&(this._composeSelectedId=null),this._composeMergeFrom===e&&(this._composeMergeFrom=null)},a.clearComposeDraft=function(){this._composeDraft=[],this._composeSelectedId=null,this._composeMergeFrom=null},a.moveComposeShape=function(e,t,r){let n=this.composeDraft().find(s=>s.id===e);if(!n)return;let i=(s,c,d)=>Math.max(c,Math.min(d,s));if(n.type==="circle")n.cx=i(n.cx+t,0,100),n.cy=i(n.cy+r,0,100);else if(n.type==="polygon"){let s=n.points.map(m=>m[0]),c=n.points.map(m=>m[1]),d=i(t,-Math.min(...s),100-Math.max(...s)),l=i(r,-Math.min(...c),100-Math.max(...c));n.points=n.points.map(([m,u])=>[m+d,u+l])}else n.x=i(n.x+t,0,100-n.w),n.y=i(n.y+r,0,100-n.h)},a.scaleComposeShape=function(e,t){let r=this.composeDraft().find(i=>i.id===e);if(!r)return;let n=(i,s,c)=>Math.max(s,Math.min(c,i));if(r.type==="circle")r.r=n(r.r*t,2,50);else if(r.type==="polygon"){let i=r.points.map(l=>l[0]),s=r.points.map(l=>l[1]),c=(Math.min(...i)+Math.max(...i))/2,d=(Math.min(...s)+Math.max(...s))/2;r.points=r.points.map(([l,m])=>[n(c+(l-c)*t,0,100),n(d+(m-d)*t,0,100)])}else{let i=r.x+r.w/2,s=r.y+r.h/2;r.w=n(r.w*t,3,100),r.h=n(r.h*t,3,100),r.x=n(i-r.w/2,0,100-r.w),r.y=n(s-r.h/2,0,100-r.h)}},a.resizeComposeShape=function(e,t,r){let n=this.composeDraft().find(d=>d.id===e);if(!n||n.type!=="rect")return;let i=(d,l,m)=>Math.max(l,Math.min(m,d)),s=n.x+n.w/2,c=n.y+n.h/2;t==="w"?(n.w=i(n.w+r,3,100),n.x=i(s-n.w/2,0,100-n.w)):(n.h=i(n.h+r,3,100),n.y=i(c-n.h/2,0,100-n.h))},a._floorFitDrafts=null,a.floorFitDraft=function(e){let t=this._floorFitDrafts;return t?t[String(e)]??null:null},a.setFloorFitDraft=function(e,t,r){this._floorFitDrafts||(this._floorFitDrafts={});let n=String(e),i=this._floorFitDrafts[n]??(r&&typeof r=="object"?{...r}:{}),s={...i,...tt(i),...tt(t)};this._floorFitDrafts[n]=s},a.resetFloorFitDraft=function(e){this._floorFitDrafts||(this._floorFitDrafts={}),this._floorFitDrafts[String(e)]={}},a.discardFloorFitDrafts=function(){this._floorFitDrafts=null},a._floorRotDrafts=null,a.floorRotDraft=function(e){let t=this._floorRotDrafts;if(!t)return null;let r=t[String(e)];return typeof r=="number"?r:null},a.setFloorRotDraft=function(e,t){this._floorRotDrafts||(this._floorRotDrafts={});let r=Number(t);Number.isFinite(r)&&(this._floorRotDrafts[String(e)]=r)},a.discardFloorRotDrafts=function(){this._floorRotDrafts=null},a.floorFitDraftRoomIds=function(){return this._floorFitDrafts?Object.keys(this._floorFitDrafts):[]},a._floorPlacementRoomId=null,a.floorPlacementRoomId=function(){return this._floorPlacementRoomId},a.setFloorPlacementRoomId=function(e){this._floorPlacementRoomId=e==null?null:String(e)},a._floorFitStep=3,a.floorFitStep=function(){return this._floorFitStep},a.setFloorFitStep=function(e){let t=Number(e);this._floorFitStep=Number.isFinite(t)&&t>0?t:3},a._composeStep=3,a.composeStep=function(){return this._composeStep},a.setComposeStep=function(e){this._composeStep=Number(e)||3},a.placeComposeShape=function(e,t,r){let n=this.composeDraft().find(s=>s.id===e);if(!n)return;let i=(s,c,d)=>Math.max(c,Math.min(d,s));if(n.type==="circle")n.cx=i(t,0,100),n.cy=i(r,0,100);else if(n.type==="polygon"){let s=n.points.map(m=>m[0]),c=n.points.map(m=>m[1]),d=(Math.min(...s)+Math.max(...s))/2,l=(Math.min(...c)+Math.max(...c))/2;this.moveComposeShape(e,t-d,r-l)}else n.x=i(t-n.w/2,0,100-n.w),n.y=i(r-n.h/2,0,100-n.h)},a.composeToSegments=function(){let e=r=>{let n=r.x+r.w/2,i=r.y+r.h/2,s=(r.angle||0)*Math.PI/180,c=Math.cos(s),d=Math.sin(s),l=(m,u)=>[Math.round((n+(m-n)*c-(u-i)*d)*100)/100,Math.round((i+(m-n)*d+(u-i)*c)*100)/100];return[l(r.x,r.y),l(r.x+r.w,r.y),l(r.x+r.w,r.y+r.h),l(r.x,r.y+r.h)]},t={};for(let r of this.composeDraft()){let n=r.group??r.id;(t[n]=t[n]||[]).push(r)}return Object.keys(t).map(r=>{let n=t[r],i=[...n].sort((c,d)=>(c.op==="subtract"?1:0)-(d.op==="subtract"?1:0)),s=n.find(c=>c.room_id!=null);return{id:r,room_id:s?s.room_id:void 0,primitives:i.map(c=>{let d=c.type==="circle"?{type:"circle",cx:c.cx,cy:c.cy,r:c.r}:c.type==="polygon"?{type:"polygon",points:c.points}:c.angle?{type:"polygon",points:e(c)}:{type:"rect",x:c.x,y:c.y,w:c.w,h:c.h};return c.op==="subtract"&&(d.op="subtract"),d})}})},a.loadComposeDraftFromSegments=function(e){let t=[];for(let n of e?.segments??[]){let i=n?.polygon_pct;!Array.isArray(i)||i.length<3||t.push({id:String(n.segment_id??`loaded_${t.length+1}`),type:"polygon",points:i.map(s=>[Number(s[0]),Number(s[1])]),room_id:n.room_id!=null?String(n.room_id):void 0})}this._composeDraft=t,this._composeSelectedId=null,this._composeMergeFrom=null,this._composeLoadedFor=this._composeKey(e);let r=0;for(let n of t){let i=/(\d+)$/.exec(n.id);i&&(r=Math.max(r,Number(i[1])))}this._composeNextId=r+1},a._composeKey=function(e){return`${e?.map_id??""}:${e?.active_custom_layout_id??""}`},a.maybeLoadComposeDraft=function(e){!e||(e.segmentation_mode??"cv")!=="custom"||this._composeLoadedFor!==this._composeKey(e)&&this.loadComposeDraftFromSegments(e)},a.assignComposeRoom=function(e,t){let r=this.composeDraft(),n=r.find(d=>d.id===e);if(!n)return;let i=t==null?void 0:String(t),s=n.room_id!=null&&String(n.room_id)===i?void 0:i,c=n.group??n.id;for(let d of r)(d.group??d.id)===c&&(d.room_id=s)},a._composeMergeFrom=null,a.composeMergeFrom=function(){return this._composeMergeFrom},a.startComposeMerge=function(e){this._composeMergeFrom=e??null},a.cancelComposeMerge=function(){this._composeMergeFrom=null},a.mergeComposeShapes=function(e,t){if(!e||!t||e===t)return;let r=this.composeDraft(),n=r.find(l=>l.id===e),i=r.find(l=>l.id===t);if(!n||!i)return;let s=n.group??n.id,c=i.group??i.id;for(let l of r)(l.group??l.id)===c&&(l.group=s);let d=n.room_id??i.room_id;for(let l of r)(l.group??l.id)===s&&(l.room_id=d)},a.splitComposeShape=function(e){let t=this.composeDraft().find(r=>r.id===e);t&&(t.group=void 0,t.op=void 0,t.room_id=void 0)},a.toggleComposeOp=function(e){let t=this.composeDraft().find(r=>r.id===e);t&&(t.op=t.op==="subtract"?void 0:"subtract")},a._composeMoveScope="room",a.composeMoveScope=function(){return this._composeMoveScope},a.setComposeMoveScope=function(e){this._composeMoveScope=e==="piece"?"piece":"room"},a._composeGroupMembers=function(e){let t=this.composeDraft(),r=t.find(i=>i.id===e);if(!r)return[];let n=r.group??r.id;return t.filter(i=>(i.group??i.id)===n)},a._composeIsMerged=function(e){return this._composeGroupMembers(e).length>=2},a._translateShape=function(e,t,r){e.type==="circle"?(e.cx+=t,e.cy+=r):e.type==="polygon"?e.points=e.points.map(([n,i])=>[n+t,i+r]):(e.x+=t,e.y+=r)},a._composeShapesBBox=function(e){let t=1/0,r=1/0,n=-1/0,i=-1/0,s=(c,d)=>{t=Math.min(t,c),n=Math.max(n,c),r=Math.min(r,d),i=Math.max(i,d)};for(let c of e)if(c.type==="circle")s(c.cx-c.r,c.cy-c.r),s(c.cx+c.r,c.cy+c.r);else if(c.type==="polygon")for(let[d,l]of c.points)s(d,l);else s(c.x,c.y),s(c.x+c.w,c.y+c.h);return{minX:t,minY:r,maxX:n,maxY:i}},a.moveComposeGroup=function(e,t,r){let n=this._composeGroupMembers(e);if(!n.length)return;let i=(l,m,u)=>Math.max(m,Math.min(u,l)),s=this._composeShapesBBox(n),c=i(t,-s.minX,100-s.maxX),d=i(r,-s.minY,100-s.maxY);for(let l of n)this._translateShape(l,c,d)},a.placeComposeGroup=function(e,t,r){let n=this._composeGroupMembers(e);if(!n.length)return;let i=this._composeShapesBBox(n);this.moveComposeGroup(e,t-(i.minX+i.maxX)/2,r-(i.minY+i.maxY)/2)},a.moveComposeScoped=function(e,t,r){this._composeMoveScope==="room"&&this._composeIsMerged(e)?this.moveComposeGroup(e,t,r):this.moveComposeShape(e,t,r)},a.placeComposeScoped=function(e,t,r){this._composeMoveScope==="room"&&this._composeIsMerged(e)?this.placeComposeGroup(e,t,r):this.placeComposeShape(e,t,r)},a.rotateComposeShape=function(e,t){let r=this.composeDraft().find(u=>u.id===e);if(!r||r.type==="circle")return;if(r.type==="rect"){r.angle=(((r.angle||0)+t)%360+360)%360;return}let n=r.points.map(u=>u[0]),i=r.points.map(u=>u[1]),s=(Math.min(...n)+Math.max(...n))/2,c=(Math.min(...i)+Math.max(...i))/2,d=t*Math.PI/180,l=Math.cos(d),m=Math.sin(d);r.points=r.points.map(([u,_])=>[Math.round((s+(u-s)*l-(_-c)*m)*100)/100,Math.round((c+(u-s)*m+(_-c)*l)*100)/100])},a._getSegmentIds=function(){return this._selectedSegmentIds||(this._selectedSegmentIds=new Set),this._selectedSegmentIds},a.selectedSegmentIds=function(){return this._getSegmentIds()},a.isSegmentSelected=function(e){return this._getSegmentIds().has(String(e))},a.toggleSegmentSelected=function(e){let t=this._getSegmentIds(),r=String(e);t.has(r)?t.delete(r):t.add(r)},a.clearSegmentSelection=function(){this._getSegmentIds().clear()},a.enableSegmentForRoom=function(e){let t=this.segmentIdForRoom(e);t&&this._getSegmentIds().add(String(t))},a.disableSegmentForRoom=function(e){let t=this.segmentIdForRoom(e);t&&this._getSegmentIds().delete(String(t))},a.selectedSegments=function(){let e=this.mapSegments(),t=[];for(let r of this._getSegmentIds()){let n=e.find(i=>String(i.segment_id)===r);n&&t.push(n)}return t},a._configSelectedSegmentId=null,a.configSelectedSegmentId=function(){return this._configSelectedSegmentId},a.setConfigSelectedSegmentId=function(e){this._configSelectedSegmentId=e!=null?String(e):null},a._segmentRoomOverlay=null,a._segRoomLegacyKey=function(){let e=this._mapSegmentsData?.map_id??"unknown";return`evcc_seg_rooms_${this.vacuumObjectId()||""}_${e}`},a._ensureSegmentRoomOverlay=function(){return this._segmentRoomOverlay||(this._segmentRoomOverlay=new Map),this._segmentRoomOverlay},a.getLegacySegmentRoomLinks=function(){try{let e=localStorage.getItem(this._segRoomLegacyKey());if(!e)return null;let t=JSON.parse(e);return!t||typeof t!="object"?null:t}catch{return null}},a.clearLegacySegmentRoomLinks=function(){try{localStorage.removeItem(this._segRoomLegacyKey())}catch{}},a.roomIdForSegment=function(e){let t=String(e),r=this.mapSegments().find(n=>String(n.segment_id)===t);return r?.room_id!=null?String(r.room_id):this._segmentRoomOverlay?.get(t)??null},a.segmentIdForRoom=function(e){let t=String(e),r=this.mapSegments().find(n=>n.room_id!=null&&String(n.room_id)===t);if(r)return String(r.segment_id);if(this._segmentRoomOverlay){for(let[n,i]of this._segmentRoomOverlay)if(i===t)return n}return null},a.assignSegmentRoom=function(e,t){let r=String(e),n=String(t),i=this._ensureSegmentRoomOverlay();for(let[s,c]of i)c===n&&s!==r&&i.delete(s);i.set(r,n)},a.unassignSegmentRoom=function(e){this._ensureSegmentRoomOverlay().delete(String(e))},a.configSelectedSegment=function(){let e=this._configSelectedSegmentId;return e?this.mapSegments().find(t=>String(t.segment_id)===e)??null:null},a._mapActionStatus=null,a.mapActionStatus=function(){return this._mapActionStatus},a.setMapActionStatus=function(e){this._mapActionStatus=e},a.clearMapActionStatus=function(){this._mapActionStatus=null};let o="map-config.delete-variant.";a.armMapVariantDelete=function(e){let t=e?String(e):null;t&&(this.disarmConfirmationsWithPrefix?.(o),this.armConfirmation?.(`${o}${t}`,{ttl:5e3,grace:0}))},a.clearMapVariantDeleteArm=function(){this.disarmConfirmationsWithPrefix?.(o)},a.mapVariantDeleteArmed=function(){let e=this.firstArmedConfirmationKey?.(o);return e?e.slice(o.length):null},a.isMapVariantDeleteArmed=function(e){return e?this.isConfirmationArmed?.(`${o}${String(e)}`)===!0:!1},a.mapNudgeStep=function(){let e=this._mapSegmentsData?.image_variants??{},t=e.dark??e.default??e.light,r=t?.width??1e3,n=t?.height??1e3;return{x:Math.max(1,Math.round(r*.005)),y:Math.max(1,Math.round(n*.005))}},a._mapZoom=1,a._mapTranslateX=0,a._mapTranslateY=0,a._mapTransformLoaded=!1,a._xformMapId=null,a._mapTransformKey=function(){return`evcc_map_xform_${this._mapCtx||"panel"}_${this.vacuumObjectId()||""}`},a._loadMapTransform=function(){if(!this._mapTransformLoaded){this._mapTransformLoaded=!0;try{let e=localStorage.getItem(this._mapTransformKey());if(!e)return;let t=JSON.parse(e),r=Number(t?.z),n=Number(t?.tx),i=Number(t?.ty);Number.isFinite(r)&&Number.isFinite(n)&&Number.isFinite(i)&&(this._mapZoom=Math.max(.5,Math.min(8,r)),this._mapTranslateX=n,this._mapTranslateY=i)}catch{}}},a._persistMapTransform=function(){this._mapXformSaveTimer&&clearTimeout(this._mapXformSaveTimer),this._mapXformSaveTimer=setTimeout(()=>{this._mapXformSaveTimer=null;try{localStorage.setItem(this._mapTransformKey(),JSON.stringify({z:this._mapZoom,tx:this._mapTranslateX,ty:this._mapTranslateY}))}catch{}},250)},a.flushMapTransform=function(){if(this._mapXformSaveTimer){clearTimeout(this._mapXformSaveTimer),this._mapXformSaveTimer=null;try{localStorage.setItem(this._mapTransformKey(),JSON.stringify({z:this._mapZoom,tx:this._mapTranslateX,ty:this._mapTranslateY}))}catch{}}},a.mapZoom=function(){return this._loadMapTransform(),this._mapZoom},a.mapTranslateX=function(){return this._loadMapTransform(),this._mapTranslateX},a.mapTranslateY=function(){return this._loadMapTransform(),this._mapTranslateY},a.resetMapTransform=function(){this._mapXformSaveTimer&&(clearTimeout(this._mapXformSaveTimer),this._mapXformSaveTimer=null),this._mapZoom=1,this._mapTranslateX=0,this._mapTranslateY=0,this._mapTransformLoaded=!0;try{localStorage.removeItem(this._mapTransformKey())}catch{}},a.applyMapZoom=function(e,t,r){this._loadMapTransform();let n=Math.max(.5,Math.min(8,e)),i=n/this._mapZoom;this._mapTranslateX=t-(t-this._mapTranslateX)*i,this._mapTranslateY=r-(r-this._mapTranslateY)*i,this._mapZoom=n,this._persistMapTransform()},a.applyMapPan=function(e,t){this._loadMapTransform(),this._mapTranslateX+=e,this._mapTranslateY+=t,this._persistMapTransform()},a.clampMapTransform=function(e,t){if(this._loadMapTransform(),!(e>0)||!(t>0))return!1;let r=this._mapZoom,n=Math.min(sn,e/2),i=Math.min(sn,t/2),s=(m,u,_)=>u>_?(u+_)/2:Math.min(Math.max(m,u),_),c=s(this._mapTranslateX,n-e*r,e-n),d=s(this._mapTranslateY,i-t*r,t-i),l=c!==this._mapTranslateX||d!==this._mapTranslateY;return this._mapTranslateX=c,this._mapTranslateY=d,l},a._dotAnchorOverlay=null,a._mapAnchorMode=!1,a._dotAnchorLegacyKey=function(){let e=this._mapSegmentsData?.map_id??"unknown";return`evcc_dot_anchors_${this.vacuumObjectId()||""}_${e}`},a._ensureDotAnchorOverlay=function(){return this._dotAnchorOverlay||(this._dotAnchorOverlay=new Map),this._dotAnchorOverlay},a.getLegacyDotAnchors=function(){try{let e=localStorage.getItem(this._dotAnchorLegacyKey());if(!e)return null;let t=JSON.parse(e);return!t||typeof t!="object"?null:t}catch{return null}},a.clearLegacyDotAnchors=function(){try{localStorage.removeItem(this._dotAnchorLegacyKey())}catch{}},a.roomDotAnchor=function(e){let t=String(e);return this._dotAnchorOverlay?.has(t)?this._dotAnchorOverlay.get(t):this._mapSegmentsData?.companion_anchors?.[t]??null},a.setRoomDotAnchor=function(e,t,r){let n=String(e);this._ensureDotAnchorOverlay().set(n,{pct_x:t,pct_y:r})},a.isMapAnchorMode=function(){return this._mapAnchorMode},a.setMapAnchorMode=function(e){this._mapAnchorMode=!!e},a.currentMapRoom=function(){let e=this.rawRobotPosition?.();if(!e||e.x==null||e.y==null)return null;let t=this.getRoomsForActiveMap?.()??[],r=50;for(let n of t){if(n.is_transition||n.isTransition)continue;let i=n.bounds;if(i&&e.x>=i.min_x-r&&e.x<=i.max_x+r&&e.y>=i.min_y-r&&e.y<=i.max_y+r)return n}return null},a._configSelectedVertexIndex=null,a.configSelectedVertexIndex=function(){return this._configSelectedVertexIndex},a.setConfigSelectedVertexIndex=function(e){this._configSelectedVertexIndex=e!=null?Number(e):null},a._mapAnimalSelection=null,a._animalSelectionKey=function(){return`evcc_animal_${this.vacuumObjectId()||""}`},a.mapAnimalSelection=function(){if(this._mapAnimalSelection===null)try{this._mapAnimalSelection=localStorage.getItem(this._animalSelectionKey())??"cat"}catch{this._mapAnimalSelection="cat"}return this._mapAnimalSelection},a.setMapAnimalSelection=function(e){this._mapAnimalSelection=e;try{localStorage.setItem(this._animalSelectionKey(),e)}catch{}},a._mapAnimalScale=null,a._animalScaleKey=function(){return`evcc_animal_scale_${this.vacuumObjectId()||""}`},a.mapAnimalScale=function(){if(this._mapAnimalScale===null)try{let e=parseFloat(localStorage.getItem(this._animalScaleKey()));this._mapAnimalScale=isFinite(e)?e:1}catch{this._mapAnimalScale=1}return this._mapAnimalScale},a.setMapAnimalScale=function(e){let t=Math.max(.5,Math.min(3,Number(e)));this._mapAnimalScale=t;try{localStorage.setItem(this._animalScaleKey(),String(t))}catch{}},a._mapAnimalEnabled=null,a._animalEnabledKey=function(){return`evcc_animal_on_${this.vacuumObjectId()||""}`},a.mapAnimalEnabled=function(){if(this._mapAnimalEnabled===null)try{this._mapAnimalEnabled=localStorage.getItem(this._animalEnabledKey())!=="0"}catch{this._mapAnimalEnabled=!0}return this._mapAnimalEnabled},a.setMapAnimalEnabled=function(e){this._mapAnimalEnabled=!!e;try{localStorage.setItem(this._animalEnabledKey(),e?"1":"0")}catch{}},a._mascotBarCollapsed=null,a._mascotBarKey=function(){return`evcc_mascot_bar_collapsed_${this.vacuumObjectId()||""}`},a.isMascotBarCollapsed=function(){if(this._mascotBarCollapsed===null)try{this._mascotBarCollapsed=localStorage.getItem(this._mascotBarKey())==="1"}catch{this._mascotBarCollapsed=!1}return this._mascotBarCollapsed},a.setMascotBarCollapsed=function(e){this._mascotBarCollapsed=!!e;try{localStorage.setItem(this._mascotBarKey(),e?"1":"0")}catch{}},a.toggleMascotBarCollapsed=function(){this.setMascotBarCollapsed(!this.isMascotBarCollapsed())},a.toggleMapAnimalEnabled=function(){this.setMapAnimalEnabled(!this.mapAnimalEnabled())},a._mapAnimalFollowsRobot=null,a._animalFollowsRobotKey=function(){return`evcc_animal_follow_${this.vacuumObjectId()||""}`},a.mapAnimalFollowsRobot=function(){if(this._mapAnimalFollowsRobot===null)try{this._mapAnimalFollowsRobot=localStorage.getItem(this._animalFollowsRobotKey())==="1"}catch{this._mapAnimalFollowsRobot=!1}return this._mapAnimalFollowsRobot},a.setMapAnimalFollowsRobot=function(e){this._mapAnimalFollowsRobot=!!e;try{localStorage.setItem(this._animalFollowsRobotKey(),e?"1":"0")}catch{}},a.toggleMapAnimalFollowsRobot=function(){this.setMapAnimalFollowsRobot(!this.mapAnimalFollowsRobot())},a._mapAnimalMoonwalk=null,a._animalMoonwalkKey=function(){return`evcc_animal_moonwalk_${this.vacuumObjectId()||""}`},a.mapAnimalMoonwalk=function(){if(this._mapAnimalMoonwalk===null)try{this._mapAnimalMoonwalk=localStorage.getItem(this._animalMoonwalkKey())==="1"}catch{this._mapAnimalMoonwalk=!1}return this._mapAnimalMoonwalk},a.setMapAnimalMoonwalk=function(e){this._mapAnimalMoonwalk=!!e;try{localStorage.setItem(this._animalMoonwalkKey(),e?"1":"0")}catch{}},a.toggleMapAnimalMoonwalk=function(){this.setMapAnimalMoonwalk(!this.mapAnimalMoonwalk())},a._mapRoomLabelsEnabled=null,a._roomLabelsEnabledKey=function(){return`evcc_map_labels_${this.vacuumObjectId()||""}`},a.mapRoomLabelsEnabled=function(){if(this._mapRoomLabelsEnabled===null)try{this._mapRoomLabelsEnabled=localStorage.getItem(this._roomLabelsEnabledKey())!=="0"}catch{this._mapRoomLabelsEnabled=!0}return this._mapRoomLabelsEnabled},a.setMapRoomLabelsEnabled=function(e){this._mapRoomLabelsEnabled=!!e;try{localStorage.setItem(this._roomLabelsEnabledKey(),e?"1":"0")}catch{}},a.toggleMapRoomLabelsEnabled=function(){this.setMapRoomLabelsEnabled(!this.mapRoomLabelsEnabled())},a._mapFloorTextureEnabled=null,a._roomFloorTextureEnabled=null,a._floorTexKey=function(e){return`evcc_floor_tex_${e}_${this.vacuumObjectId()||""}`},a._readFloorTex=function(e){try{let t=localStorage.getItem(this._floorTexKey(e));return t!==null?t!=="0":localStorage.getItem(`evcc_floor_tex_${this.vacuumObjectId()||""}`)!=="0"}catch{return!0}},a._writeFloorTex=function(e,t){try{localStorage.setItem(this._floorTexKey(e),t?"1":"0")}catch{}},a.mapFloorTextureEnabled=function(){return this._mapFloorTextureEnabled===null&&(this._mapFloorTextureEnabled=this._readFloorTex("map")),this._mapFloorTextureEnabled},a.setMapFloorTextureEnabled=function(e){this._mapFloorTextureEnabled=!!e,this._writeFloorTex("map",!!e)},a.toggleMapFloorTextureEnabled=function(){this.setMapFloorTextureEnabled(!this.mapFloorTextureEnabled())},a.roomFloorTextureEnabled=function(){return this._roomFloorTextureEnabled===null&&(this._roomFloorTextureEnabled=this._readFloorTex("rooms")),this._roomFloorTextureEnabled},a.setRoomFloorTextureEnabled=function(e){this._roomFloorTextureEnabled=!!e,this._writeFloorTex("rooms",!!e)},a.toggleRoomFloorTextureEnabled=function(){this.setRoomFloorTextureEnabled(!this.roomFloorTextureEnabled())}}var ln={"vacuum and mop":"vacuum_mop","vacuum & mop":"vacuum_mop","vacuum+mop":"vacuum_mop","vac & mop":"vacuum_mop",vacmop:"vacuum_mop"};function ft(a){let o=String(a??"").trim().toLowerCase();return o&&(ln[o]?ln[o]:o.includes("vacuum")&&o.includes("mop")?"vacuum_mop":o)}function dn(a){a.openRoomEditor=function(e,t){let n=this.getRoomsForActiveMap().find(i=>String(i.id)===String(e)&&String(i.mapId)===String(t));n&&(this._roomEditorRoomId=n.id,this._roomEditorMapId=n.mapId,this._roomEditorFields={clean_mode:this._canonicalCleanModeDisplay(n.cleanMode??"vacuum"),fan_speed:n.fanSpeed??null,water_level:(()=>{let i=n.waterLevel??null;return String(i??"").trim().toLowerCase()==="off"?null:i})(),clean_intensity:n.cleanIntensity??n.selected_profile_details?.clean_intensity??"",clean_passes:n.cleanPasses??1,edge_mopping:n.edgeMopping??!1,color:n.color??null,profile_name:n.profileName??"vacuum_quick"},this._syncEditorProfileFromFields())},a.closeRoomEditor=function(){this._roomEditorRoomId=null,this._roomEditorMapId=null,this._roomEditorFields=null,this._skipRefreshOnClose=!1,this._roomEditorSaveError=null},a.setRoomEditorSaveError=function(e){this._roomEditorSaveError=e??null},a.roomEditorSaveError=function(){return this._roomEditorSaveError??null},a.setSkipRefreshOnClose=function(e){this._skipRefreshOnClose=!!e},a.shouldSkipRefreshOnClose=function(){return!!this._skipRefreshOnClose},a.isRoomEditorOpen=function(){return this._roomEditorRoomId!=null},a.activeEditorRoom=function(){return this._roomEditorRoomId?this.getRoomsForActiveMap().find(t=>String(t.id)===String(this._roomEditorRoomId)&&String(t.mapId)===String(this._roomEditorMapId))??null:null},a.editorFields=function(){return this._roomEditorFields??null},a.availableEditorProfiles=function(){return this.roomProfilesLibrary?.()??{}},a.editorProfileLabels=function(){return Object.fromEntries(this.roomProfilesList?.().map(e=>[e.name,e.label])??[])},a.getEditorProfileDefinition=function(e){return this.roomProfileDefinition?.(e)??null},a._normalizeOptionList=function(e){let t=new Set,r=[];for(let n of e??[]){let i=String(n??"").trim();if(!i)continue;let s=i.toLowerCase();t.has(s)||(t.add(s),r.push(i))}return r};let o=e=>String(e??"").trim().toLowerCase().replace(/[\s+_-]+/g,"");a._canonicalCleanModeDisplay=function(e){let t=String(e??"").trim();switch(ft(t)){case"vacuum_mop":return"Vacuum and mop";case"vacuum":return"Vacuum";case"mop":return"Mop";default:return t}},a._canonicalCleanModeCompare=function(e){let t=ft(e);return t==="vacuum"||t==="mop"||t==="vacuum_mop"?t:o(e)},a._normalizeEditorComparisonValue=function(e,t=""){if(t==="clean_mode")return this._canonicalCleanModeCompare(e);if(e==null)return null;if(typeof e=="boolean")return e;if(typeof e=="number")return Number(e);let r=String(e).trim(),n=r.toLowerCase();if(n==="true")return!0;if(n==="false")return!1;let i=Number(r);return!Number.isNaN(i)&&r!==""?i:n},a._buildComparableProfileFields=function(e){let t=this.isEditorRoomCarpet(),r=this._canonicalCleanModeDisplay(e?.clean_mode??"vacuum"),n=this.isMopMode(r)&&!t;return{clean_mode:r,fan_speed:e?.fan_speed??null,water_level:n?e?.water_level??null:null,clean_intensity:e?.clean_intensity??null,clean_passes:Number(e?.clean_passes??1),edge_mopping:n?!!e?.edge_mopping:!1}},a._editorFieldsMatchProfile=function(e,t){if(!e||!t)return!1;let r=this._buildComparableProfileFields(t);return this._normalizeEditorComparisonValue(e.clean_mode,"clean_mode")===this._normalizeEditorComparisonValue(r.clean_mode,"clean_mode")&&this._normalizeEditorComparisonValue(e.fan_speed)===this._normalizeEditorComparisonValue(r.fan_speed)&&this._normalizeEditorComparisonValue(e.water_level)===this._normalizeEditorComparisonValue(r.water_level)&&this._normalizeEditorComparisonValue(e.clean_intensity,"clean_intensity")===this._normalizeEditorComparisonValue(r.clean_intensity,"clean_intensity")&&this._normalizeEditorComparisonValue(e.clean_passes)===this._normalizeEditorComparisonValue(r.clean_passes)&&this._normalizeEditorComparisonValue(e.edge_mopping)===this._normalizeEditorComparisonValue(r.edge_mopping)},a.matchingEditorProfileName=function(e=null){let t=e??this.editorFields();if(!t)return null;let r=this.availableEditorProfiles();for(let[n,i]of Object.entries(r))if(this._editorFieldsMatchProfile(t,i))return n;return null},a._syncEditorProfileFromFields=function(){if(!this._roomEditorFields)return;let e=this.matchingEditorProfileName(this._roomEditorFields);this._roomEditorFields={...this._roomEditorFields,profile_name:e??"custom"}},a.applyEditorProfile=function(e){if(!this._roomEditorFields)return;let t=this.getEditorProfileDefinition(e);if(!t)return;let r=this._canonicalCleanModeDisplay(t.clean_mode??this._roomEditorFields.clean_mode??"vacuum"),n=this.isEditorRoomCarpet(),i=this.isMopMode(r)&&!n;this._roomEditorFields={...this._roomEditorFields,profile_name:String(e),clean_mode:r,fan_speed:t.fan_speed??null,water_level:i?t.water_level??null:null,clean_intensity:t.clean_intensity??null,clean_passes:Number(t.clean_passes??1),edge_mopping:i?!!t.edge_mopping:!1}},a.updateEditorField=function(e,t){if(!this._roomEditorFields)return;if(e==="profile_name"){t==="custom"?this._roomEditorFields={...this._roomEditorFields,profile_name:"custom"}:this.applyEditorProfile(t);return}let r=e==="clean_mode"?this._canonicalCleanModeDisplay(t):t;this._roomEditorFields={...this._roomEditorFields,[e]:r},e==="clean_mode"&&!this.isMopMode(r)&&(this._roomEditorFields.water_level=null,this._roomEditorFields.edge_mopping=!1),e==="clean_mode"&&this.isEditorRoomCarpet()&&(this._roomEditorFields.water_level=null,this._roomEditorFields.edge_mopping=!1),this._syncEditorProfileFromFields()},a.isMopMode=function(e){let t=this._canonicalCleanModeCompare(e);return t.includes("mop")||t.includes("wash")},a.isEditorRoomCarpet=function(){let e=this.activeEditorRoom();if(!e)return!1;if(e.carpet===!0)return!0;let t=String(e.floorType??"").toLowerCase();return t==="carpet"||t.startsWith("carpet_")||t.startsWith("carpet-")},a.showWaterLevel=function(){if(this.isEditorRoomCarpet()||this.waterLevelOptions().length===0&&!this.waterLevelRange())return!1;let e=this.mopActive();if(e!==null&&!this.supportsSettableMop())return e;let t=this.editorFields();return t?this.isMopMode(t.clean_mode):!1},a.supportsSettableMop=function(){return!!this.dashboardSnapshot?.()?.supports_water_control},a.mopActive=function(){let e=this.dashboardSnapshot?.()?.mop_active;return e==null?null:!!e},a.supportsRoomProfiles=function(){let e=this.dashboardSnapshot?.()?.supports_room_profiles;return e==null?!0:!!e},a.maxCleanPasses=function(){let e=Number(this.dashboardSnapshot?.()?.max_clean_passes);return Number.isFinite(e)&&e>=1?Math.min(Math.trunc(e),9):2},a.passesIsGlobal=function(){return!!this.dashboardSnapshot?.()?.passes_is_global},a.showEdgeMopping=function(){if(this.isEditorRoomCarpet()||!this.supportsEdgeMopping())return!1;let e=this.editorFields();return e?this.isMopMode(e.clean_mode):!1},a._buildOptionListForRole=function(e,t,r){let n=this.adapterOptionsFor?.(e)??[];if(n.length===0)return[];let i=r||(l=>String(l??"").trim().toLowerCase()),s=new Set,c=[];for(let l of n){let m=String(l?.value??"").trim();if(!m)continue;let u=i(m);s.has(u)||(s.add(u),c.push({value:m,label:String(l?.label??m)}))}let d=String(this.editorFields?.()?.[t]??"").trim();return d&&!s.has(i(d))&&c.push({value:d,label:d}),c},a.cleanModeOptions=function(){let e=this._buildOptionListForRole("clean_mode","clean_mode",t=>this._canonicalCleanModeCompare(t));return this.isEditorRoomCarpet()?e.filter(t=>!this.isMopMode(t.value)):e},a.suctionLevelOptions=function(){return this._buildOptionListForRole("fan_speed","fan_speed")},a.waterLevelRange=function(){return this.adapterRangeFor?.("water_level")??null},a.waterLevelOptions=function(){let e=this._buildOptionListForRole("water_level","water_level"),t=this.editorFields();return t&&!this.isEditorRoomCarpet()&&this.isMopMode(t.clean_mode)?e.filter(r=>String(r?.value??"").trim().toLowerCase()!=="off"):e},a.cleanIntensityOptions=function(){return this._buildOptionListForRole("clean_intensity","clean_intensity")},a.isCustomProfile=function(){let e=this.editorFields();return e?String(e.profile_name??"").toLowerCase()==="custom":!1},a.currentEditorManagedProfileName=function(){let e=this.editorFields();if(!e)return null;let t=String(e.profile_name??"").trim();return!t||t.toLowerCase()==="custom"?null:t}}function un(a){a._ensureRoomProfilesState=function(){return this._roomProfilesState||(this._roomProfilesState={profile_count:0,protected_profile_names:[],profiles:{}}),this._roomProfilesState},a._normalizeRoomProfile=function(o,e={}){return{name:String(o??""),label:String(e?.label??o??"Unnamed Profile"),clean_mode:String(e?.clean_mode??"vacuum"),fan_speed:String(e?.fan_speed??""),water_level:String(e?.water_level??""),clean_intensity:String(e?.clean_intensity??""),clean_passes:Number(e?.clean_passes??1),carpet:!!e?.carpet,edge_mopping:!!e?.edge_mopping}},a.setRoomProfilesLibrary=function(o){let e=this._ensureRoomProfilesState(),t=o?.profiles&&typeof o.profiles=="object"&&!Array.isArray(o.profiles)?o.profiles:{},r=Array.isArray(o?.protected_profile_names)?o.protected_profile_names.map(n=>String(n)):[];e.profile_count=Number(o?.profile_count??Object.keys(t).length??0),e.protected_profile_names=r,e.profiles=Object.fromEntries(Object.entries(t).map(([n,i])=>[String(n),this._normalizeRoomProfile(n,i)]).filter(([n])=>n))},a.roomProfilesLibrary=function(){return this._ensureRoomProfilesState().profiles},a.roomProfilesCount=function(){return this._ensureRoomProfilesState().profile_count??0},a.protectedRoomProfileNames=function(){return this._ensureRoomProfilesState().protected_profile_names??[]},a.isProtectedRoomProfile=function(o){let e=String(o??"").trim();return e?this.protectedRoomProfileNames().includes(e):!1},a.roomProfileDefinition=function(o){let e=String(o??"").trim();return e?this.roomProfilesLibrary()?.[e]??null:null},a.roomProfilesList=function(){let o=this.roomProfilesLibrary();return Object.values(o).sort((e,t)=>{let r=this.isProtectedRoomProfile(e.name),n=this.isProtectedRoomProfile(t.name);return r!==n?r?-1:1:String(e.label).localeCompare(String(t.label),void 0,{sensitivity:"base"})})},a.customRoomProfiles=function(){return this.roomProfilesList().filter(o=>!this.isProtectedRoomProfile(o.name))},a.makeRoomProfileName=function(o,e=null){let r=String(o??"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").replace(/_+/g,"_"),n=r?`custom_${r}`:"custom_profile",i=String(e??"").trim();if(i&&i===n)return i;let s=new Set(Object.keys(this.roomProfilesLibrary()??{}));if(!s.has(n))return n;let c=2;for(;s.has(`${n}_${c}`);)c+=1;return`${n}_${c}`}}function gt(a){return a==null?[]:(Array.isArray(a)?a:[a]).map(e=>String(e??"").trim()).filter(e=>e!=="")}function Lt(a=[]){let o={},e=[];for(let t of a){let r=String(t.id);o[r]=gt(t.grantsAccessTo),t.isDockRoom&&e.push(r)}return{dockRoomIds:e,grants:o}}function Js(a,o,e){return{...a,grants:{...a.grants,[String(o)]:gt(e)}}}function Ga(a,o=""){let e=new Map,t=String(o);for(let[r,n]of Object.entries(a.grants??{}))if(r!==t)for(let i of n)e.has(i)||e.set(i,r);return e}function Ua(a){let o=a.grants??{},e=new Set,t=new Set,r=n=>{if(t.has(n))return!0;if(e.has(n))return!1;e.add(n),t.add(n);for(let i of o[n]??[])if(i in o&&r(i))return!0;return t.delete(n),!1};return Object.keys(o).some(n=>r(n))}function mn(a,o){let e=new Set((o.dockRoomIds??[]).map(String));if(!e.size)return[];let t=new Set;for(let r of Object.values(o.grants??{}))for(let n of r)t.add(n);return a.filter(r=>{let n=String(r.id);return e.has(n)?!1:!t.has(n)})}function ec(a,o={}){return(a.dockRoomIds??[]).length>0?{allowed:!0,code:null}:o.isDockRoom?{allowed:!0,code:null}:o.changesLinks?{allowed:!1,code:"no_dock_room"}:{allowed:!0,code:null}}function _n(a,o,e,t=[],r={}){let n=String(e??"").trim(),i=new Set(a.map(w=>String(w.id))),s=gt(t),c=s.filter((w,S)=>s.indexOf(w)!==S),d=Array.from(new Set(s)),l=d.includes(n),m=d.filter(w=>!i.has(w)),u=[];i.has(n)||u.push({code:"missing_room",scope:"card",params:{},message:"This room no longer exists on the active map."}),l&&u.push({code:"self_reference",scope:"card",params:{},message:"A room cannot grant access to itself."}),c.length&&u.push({code:"duplicate_edges",scope:"card",params:{},message:"Each access link can only appear once.",roomIds:Array.from(new Set(c))}),m.length&&u.push({code:"missing_room_references",scope:"card",params:{},message:"All access links must point to rooms on the current map.",roomIds:m});let _=Ga(o,n),h=d.filter(w=>_.has(w)&&i.has(w));if(h.length){let w=Object.fromEntries(a.map(S=>[String(S.id),S.name]));for(let S of h){let k=_.get(S),x=w[k]??`Room ${k}`,M=w[S]??`Room ${S}`;u.push({code:"multiple_inbound",scope:"card",params:{target:M,claimant:x},message:`${M} already has an inbound link from ${x}. Each room can only be reached from one room.`,roomIds:[S,k].filter(Boolean)})}}let f=d.filter(w=>i.has(w)),v=Js(o,n,f),b=JSON.stringify(gt(o.grants?.[n]))!==JSON.stringify(f),y=ec(o,{isDockRoom:!!r.isDockRoom,changesLinks:b});return y.allowed||u.push({code:y.code,scope:"card",params:{},message:"Set a dock room before linking rooms. The dock room is the origin of the access tree."}),!u.length&&Ua(v)&&u.push({code:"cycle",scope:"card",params:{},message:"This access setup would create a loop in the room graph."}),{valid:u.length===0,issues:u,normalizedGrantsAccessTo:f}}function pn(a){a._normalizeRoomReferenceList=function(e){return gt(e)},a._buildRoomAccessAdjacency=function(e=[]){return Lt(e).grants},a._roomAccessGraphHasCycle=function(e={}){return Ua({grants:e})},a.roomAccessGraph=function(e=null){let t=e==null?this.getRoomsForActiveMap():this.getRoomsForMap(e),r=this._buildRoomAccessAdjacency(t);return t.map(n=>{let i=String(n.id),s=r[i]??[],c=t.filter(d=>(r[String(d.id)]??[]).includes(i)).map(d=>String(d.id));return{roomId:i,grantsAccessTo:s,requiresAccessFrom:c}})},a.validateRoomAccessUpdate=function(e,t,r=[]){let n=this.getRoomsForMap(e);return _n(n,Lt(n),t,r)},a.orphanedRooms=function(e=null){let t=e!=null?this.getRoomsForMap(e):this.getRoomsForActiveMap();return mn(t,Lt(t))},a._buildClaimedTargetMap=function(e=[],t=""){return Ga(Lt(e),t)},a.setStartStatus=function(e){this._startStatus=e??null},a.startPreflight=function(){let e=this.dashboardJobControl?.()?.preflight??this.dashboardStartStatus?.()?.preflight??this._startStatus?.preflight??null;if(e)return e;let t=this._startStatus??this.dashboardStartStatus?.()??null;return t?.selected_room_ids||t?.blocked_rooms||t?.modified_rooms?t:null},a.startMopCarpetWarning=function(){let e=this.startPreflight()?.mop_carpet_warning;return e?String(e):null},a.startOrderAdvisory=function(){let e=this.startPreflight()?.order_advisory;return e?String(e):null},a.strictOrder=function(){return!!this._strictOrder},a.toggleStrictOrder=function(){return this._strictOrder=!this._strictOrder,this._strictOrder},a.setStartConfirmation=function(e=null,t=null){this._startConfirmation={preflight:e??this.startPreflight(),confirmToken:t??e?.confirm_token??null}},a.clearStartConfirmation=function(){this._startConfirmation=null},a.startConfirmation=function(){return this._startConfirmation??null},a.startRequiresConfirmation=function(){return!!(this._startConfirmation?.confirmToken||this._startConfirmation?.preflight?.requires_confirmation)},a.startConfirmationToken=function(){return this._startConfirmation?.confirmToken??this._startConfirmation?.preflight?.confirm_token??null},a.requestCancelRunConfirmation=function(){this.armConfirmation?.("rooms.cancel-run",{ttl:0,grace:700})},a.clearCancelRunConfirmation=function(){this.disarmConfirmation?.("rooms.cancel-run")},a.cancelRunRequiresConfirmation=function(){return this.isConfirmationArmed?.("rooms.cancel-run")===!0},a.cancelRunConfirmGuardActive=function(){return this.isConfirmationGuardActive?.("rooms.cancel-run")===!0},a.requestClearQueueConfirmation=function(){this.armConfirmation?.("rooms.clear-queue",{ttl:5e3,grace:700})},a.clearClearQueueConfirmation=function(){this.disarmConfirmation?.("rooms.clear-queue")},a.clearQueueRequiresConfirmation=function(){return this.isConfirmationArmed?.("rooms.clear-queue")===!0},a.clearQueueConfirmGuardActive=function(){return this.isConfirmationGuardActive?.("rooms.clear-queue")===!0},a.hasActiveRun=function(){let e=String(this.vacuumState()??"").toLowerCase();return e==="cleaning"||e==="paused"?!0:this._dashboardJobIsActive?.()??!1},a.shouldShowLiveQueue=function(){return(this.dashboardJobProgressTimeline?.()??[]).length>0&&this.hasActiveRun()},a.canPauseRun=function(){let e=this.dashboardJobControl?.();return e&&"can_pause"in e?!!e.can_pause:String(this.vacuumState()??"").toLowerCase()==="cleaning"},a.canResumeRun=function(){let e=this.dashboardJobControl?.();return e&&"can_resume"in e?!!e.can_resume:String(this.vacuumState()??"").toLowerCase()==="paused"},a.activeMapId=function(){let e=this.dashboardSnapshot?.()?.map_switcher?.current_map_id;if(e&&!It.has(String(e)))return String(e);let t=Ct.activeMap(this.vacuumEntityId()),r=this.stateOf(t);if(r&&!It.has(String(r)))return String(r);let n=this._findRoomSwitchEntities();return n.length>0?String(n[0].attributes.map_id??"1"):"1"},a.queueChipLongPressMs=function(){let e=Number(this.config?.theme?.queue_chip_long_press_ms),t=Number(this.config?.queue_chip_long_press_ms),r=Number.isFinite(e)?e:Number.isFinite(t)?t:450;return Math.min(1e3,Math.max(250,r))},a._findRoomSwitchEntities=function(){let e=this.hass,t=this.vacuumEntityId();if(!e?.states||!t)return[];let r=[];for(let[n,i]of Object.entries(e.states)){if(!n.startsWith("switch."))continue;let s=i?.attributes;s&&s.vacuum_entity_id===t&&s.room_id!=null&&s.map_id!=null&&"enabled"in s&&r.push({entityId:n,state:i.state,attributes:s})}return r},a._findRoomOrderNumberEntities=function(){let e=this.hass,t=this.vacuumEntityId();if(!e?.states||!t)return[];let r=[];for(let[n,i]of Object.entries(e.states)){if(!n.startsWith("number."))continue;let s=i?.attributes;s&&s.vacuum_entity_id===t&&s.room_id!=null&&s.map_id!=null&&r.push({entityId:n,state:i.state,attributes:s})}return r},a.findRoomOrderNumberEntityId=function(e,t){let r=Object.values(this.hass?.states??{}),n=String(e),i=String(t),s=r.filter(d=>{if(!d?.entity_id?.startsWith("number."))return!1;let l=d.attributes??{};return String(l.map_id)===n&&String(l.room_id)===i});return s.find(d=>String(d.entity_id).toLowerCase().endsWith("_order"))?.entity_id??s[0]?.entity_id??null},a.findRoomSwitchEntityId=function(e,t){let r=this._findRoomSwitchEntities(),n=String(t),i=String(e);return r.find(c=>String(c.attributes.map_id)===i&&String(c.attributes.room_id)===n)?.entityId??null},a.getRoomsForActiveMap=function(){let e=this.activeMapId();return this.getRoomsForMap(e)},a.getRoomsForMap=function(e){let t=this._findRoomSwitchEntities(),r=this._findRoomOrderNumberEntities(),n={};for(let s of r){if(String(s.attributes.map_id)!==String(e))continue;let c=String(s.attributes.room_id),d=Number(s.state),l=String(s.entityId).toLowerCase().endsWith("_order");Number.isFinite(d)&&(!(c in n)||l)&&(n[c]=d)}let i=t.filter(s=>String(s.attributes.map_id)===String(e)).map(s=>{let c=String(s.attributes.room_id),d=s.state==="on",l=c in n?n[c]:s.attributes.order;return this._normalizeRoom(s.attributes,d,l)});return i.sort((s,c)=>{let d=(s.order??999)-(c.order??999);return d!==0?d:String(s.name).localeCompare(String(c.name))}),i},a._normalizeRoom=function(e,t,r=null){let n=Number(e.room_id),i=String(e.map_id??""),s=String(e.room_name??`Room ${e.room_id}`),c=e.slug??null,d=t!==void 0?!!t:!!e.enabled,l=Number(r??e.order??999),m=String(e.profile_name??"vacuum_quick"),u=e.profile_label??null,_=e.profile_subtitle??null,h=String(e.floor_type??""),f=String(e.floor_material??""),v=Number(e.floor_rotation??0)||0,b=e.floor_fit&&typeof e.floor_fit=="object"&&!Array.isArray(e.floor_fit)?{...e.floor_fit}:{},y=e.floor_type_label??null,w=String(e.carpet_type??""),S=e.carpet_type_label??null,k=!!(e.carpet??(()=>{let nt=String(h).toLowerCase();return nt==="carpet"||nt.startsWith("carpet_")||nt.startsWith("carpet-")})()),x=e.clean_mode??"vacuum",M=e.fan_speed??null,F=e.water_level??null,N=e.clean_intensity??null,I=Number(e.clean_passes??1),G=!!(e.edge_mopping??!1),O=e.clean_mode_label??null,X=e.fan_speed_label??null,ne=e.water_level_label??null,ae=e.clean_intensity_label??e.path_type_label??null,T=e.clean_passes_label??null,A=e.edge_mopping_label??null,C=String(x??"").toLowerCase(),U=C==="vacuum"||C==="vacuum only"||C.includes("vacuum")&&!C.includes("mop"),V=C==="mop"||C==="vacuum_mop"||C.includes("mop")||C.includes("wash"),D=!!(e.is_dock_room??e.isDockRoom??!1),ee=!!(e.is_transition??e.isTransition??!1),le=!!(e.transition_candidate??e.transitionCandidate??!1),ie=Number(e.transition_score??e.transitionScore??0),me=this._normalizeRoomReferenceList(e.grants_access_to??e.grantsAccessTo),he=this._normalizeRoomReferenceList(e.requires_access_from??e.requiresAccessFrom),fe=e.rules??e.automation_rules,de=Array.isArray(fe)?fe:[],we=e.last_cleaned_at??null,Le=e.last_vacuumed_at??null,J=e.last_mopped_at??null,Ve=e.last_job_mode??null,te=e.color??null;return{id:n,mapId:i,name:s,slug:c,enabled:d,order:l,color:te,profileName:m,profileLabel:u,profileSubtitle:_,lastCleanedAt:we,lastVacuumedAt:Le,lastMoppedAt:J,lastJobMode:Ve,floorType:h,floorTypeLabel:y,carpetType:w,carpetTypeLabel:S,carpet:k,cleanMode:x,cleanModeLabel:O,fanSpeed:M,fanSpeedLabel:X,waterLevel:F,waterLevelLabel:ne,cleanIntensity:N,cleanIntensityLabel:ae,cleanPasses:I,cleanPassesLabel:T,edgeMopping:G,edgeMoppingLabel:A,isCustomProfile:m.toLowerCase()==="custom",isVacuumOnly:U,isMopCapable:V,isDockRoom:D,isTransition:ee,transitionCandidate:le,transitionScore:ie,rules:de,profile:m,passes:I,grantsAccessTo:me,requiresAccessFrom:he,profile_name:m,floor_type:h,floor_type_label:y,floor_material:f,floor_rotation:v,floor_fit:b,carpet_type:w,carpet_type_label:S,clean_mode:x,clean_mode_label:O,fan_speed:M,fan_speed_label:X,water_level:F,water_level_label:ne,clean_intensity:N,clean_intensity_label:ae,clean_passes:I,clean_passes_label:T,edge_mopping:G,edge_mopping_label:A,map_id:i,room_id:n,room_name:s,grants_access_to:me,requires_access_from:he,is_transition:ee,transition_candidate:le,transition_score:ie}},a._roomModeIncludesMop=function(e){let t=String(e??"").toLowerCase();return t==="mop"||t==="vacuum_mop"||t.includes("mop")||t.includes("wash")},a.enabledRoomCount=function(){return this.getRoomsForActiveMap().filter(e=>e.enabled).length},a._startStatusFlag=function(e){let t=this.dashboardJobControl?.()?.[e]??this.dashboardStartStatus?.()?.[e]??this._startStatus?.[e];if(typeof t=="boolean")return t;if(t==null)return!1;let r=String(t).trim().toLowerCase();return r==="true"||r==="1"||r==="yes"},a._localStartBlockReason=function(){if(this.enabledRoomCount()<1)return"no_rooms_included";let e=String(this.vacuumState()??"").toLowerCase();return e==="cleaning"?"already_cleaning":e==="returning"?"returning_to_dock":e==="error"?"vacuum_error":null},a.canStartCleaning=function(){if(this._localStartBlockReason()&&!this.startRequiresConfirmation())return!1;let t=this.dashboardJobControl?.();return t&&t.can_start!=null?!!t.can_start:this._startStatus?!this._startStatusFlag("blocked"):!0};let o=(e,t=null)=>({code:String(e??""),params:t?.reason_params??{},message:t?.message??t?.reason_detail??null});a.startBlockedReason=function(){if(this.startRequiresConfirmation())return null;let e=this._localStartBlockReason();if(e)return o(e);let t=this.dashboardJobControl?.();if(t){if(this._startStatusFlag("blocked"))return o(t.reason??"start_blocked",t);if(this._startStatusFlag("warning")){let n=o(t.reason??"",t);return n.message||n.code?n:null}}let r=this.dashboardStartStatus?.()??this._startStatus??null;if(this._startStatus||this.dashboardStartStatus?.()){if(this._startStatusFlag("blocked"))return o(r?.reason??"start_blocked",r);if(this._startStatusFlag("warning")){let n=o(r?.reason??"",r);return n.message||n.code?n:null}return null}return null},a.hasStartWarning=function(){return this._localStartBlockReason()?!1:this._startStatusFlag("warning")},a.startStatusReason=function(){return this.dashboardJobControl?.()?.reason??this.dashboardStartStatus?.()?.reason??this._startStatus?.reason??null},a.activeJobRooms=function(){let e=this.dashboardJobProgressTimeline?.()??[];if(this.shouldShowLiveQueue())return e.map((n,i)=>({jobOrder:n.position??i+1,name:n.room_name??`Room ${n.room_id??i+1}`}));let t=String(this.vacuumState()??"").toLowerCase();return new Set(["docked","idle","error"]).has(t)&&this._activeJobRooms?.length&&(this._activeJobRooms=null),this._activeJobRooms??null}}function hn(a,o=95){if(a==null||a==="")return o;let e=Math.round(Number(a));return Number.isFinite(e)?Math.max(1,Math.min(e,100)):o}function tc(a){return!!a&&a.type==="charge_wait"}function ac(a){return!!a&&a.type==="wait"}function oc(a){return!!a&&a.type==="zone"}var rc=1,nc=1440,aa=30;function fn(a,o=aa){if(a==null||a==="")return o;let e=Math.round(Number(a));return Number.isFinite(e)?Math.max(rc,Math.min(e,nc)):o}function at(a,o){let e=Math.trunc(Number(a));return Number.isFinite(e)?Math.max(0,Math.min(e,Math.max(0,o))):0}function gn(a,o,e){let t=Array.isArray(a)?[...a]:[];if(!t.length)return t;let r=at(o,t.length-1),n=at(e,t.length-1);if(n===0&&t.length>1&&oc(t[r]))return t;let[i]=t.splice(r,1);return t.splice(n,0,i),t}function vn(a,o){return a===0||a===o}function bn(a,o,e=95){let t=Array.isArray(a)?[...a]:[],r=at(o,t.length);return vn(r,t.length)||t.splice(r,0,{type:"charge_wait",target_battery_percent:hn(e)}),t}function yn(a,o){let e=Array.isArray(a)?[...a]:[];if(!e.length)return e;let t=at(o,e.length-1);return e.splice(t,1),e}function wn(a,o,e){let t=Array.isArray(a)?[...a]:[];if(!t.length)return t;let r=at(o,t.length-1),n=t[r];return tc(n)&&(t[r]={...n,target_battery_percent:hn(e,n.target_battery_percent)}),t}function Sn(a,o,e=aa){let t=Array.isArray(a)?[...a]:[],r=at(o,t.length);return vn(r,t.length)||t.splice(r,0,{type:"wait",wait_minutes:fn(e)}),t}function xn(a,o,e){let t=Array.isArray(a)?[...a]:[];if(!t.length)return t;let r=at(o,t.length-1),n=t[r];return ac(n)&&(t[r]={...n,wait_minutes:fn(e,n.wait_minutes)}),t}function Wa(a){return{type:"room_group",rooms:(Array.isArray(a)?a:[]).filter(e=>e&&e.enabled&&e.id!=null).map(e=>{let t={room_id:Number(e.id)};return e.cleanMode!=null&&(t.clean_mode=e.cleanMode),e.fanSpeed!=null&&(t.fan_speed=e.fanSpeed),e.waterLevel!=null&&(t.water_level=e.waterLevel),e.cleanIntensity!=null&&(t.clean_intensity=e.cleanIntensity),e.cleanPasses!=null&&(t.clean_passes=Number(e.cleanPasses)),e.edgeMopping!=null&&(t.edge_mopping=!!e.edgeMopping),t})}}function kn(a){a._emptyRunProfileDraft=function(){return{name:"",expose_as_button:!1,strict_order:!1,steps:[],stepsExpanded:!1}},a._cloneRunProfileSteps=function(o){return JSON.parse(JSON.stringify(Array.isArray(o)?o:[]))},a._normalizeRunProfilesPayload=function(o){return Array.isArray(o)?{profiles:o,library:{}}:o&&typeof o=="object"?{profiles:Array.isArray(o.profiles)?o.profiles:Array.isArray(o.saved_run_profiles)?o.saved_run_profiles:[],library:o.library&&typeof o.library=="object"&&!Array.isArray(o.library)?o.library:{}}:{profiles:[],library:{}}},a._deriveHasStops=function(o){if(!Array.isArray(o))return!1;let e=0;for(let t of o){let r=t?.type;if(r==="charge_wait"||r==="wait"||r==="zone")return!0;r==="room_group"&&(e+=1)}return e>1},a._normalizeRunProfile=function(o){let e=Array.isArray(o?.steps)?o.steps:[];return{id:String(o?.id??o?.profile_id??""),name:String(o?.name??"Unnamed Profile"),vacuum_entity_id:String(o?.vacuum_entity_id??""),map_id:String(o?.map_id??""),room_count:Number(o?.room_count??0),room_ids:Array.isArray(o?.room_ids)?o.room_ids:[],room_names:Array.isArray(o?.room_names)?o.room_names:[],room_names_label:String(o?.room_names_label??""),expose_as_button:!!o?.expose_as_button,strict_order:!!o?.strict_order,summary:String(o?.summary??""),created_at:String(o?.created_at??""),updated_at:String(o?.updated_at??""),rooms:Array.isArray(o?.rooms)?o.rooms:[],steps:e,has_charge_steps:!!o?.has_charge_steps,has_stops:o?.has_stops!=null?!!o.has_stops:this._deriveHasStops(e)}},a._ensureRunProfilesState=function(){return this._runProfilesState||(this._runProfilesState={profiles:[],selectedProfileId:null,appliedProfileId:null,steppedPreviewCollapsed:!1,editorOpen:!1,editorMode:"new",editorProfileId:null,draft:this._emptyRunProfileDraft()}),this._runProfilesState},a.setRunProfilesLibrary=function(o){let e=this._ensureRunProfilesState(),t=this._normalizeRunProfilesPayload(o),r=t.profiles.map(n=>{let i=String(n?.id??n?.profile_id??""),s=i&&t.library?.[i]?t.library[i]:null;return this._normalizeRunProfile({...n,...s??{}})}).filter(n=>n.id);e.profiles=r,e.selectedProfileId&&!r.some(n=>n.id===e.selectedProfileId)&&(e.selectedProfileId=null),e.editorProfileId&&!r.some(n=>n.id===e.editorProfileId)&&(e.editorOpen=!1,e.editorMode="new",e.editorProfileId=null,e.draft=this._emptyRunProfileDraft())},a.savedRunProfiles=function(){return this._ensureRunProfilesState().profiles},a.savedRunProfilesCount=function(){return this.savedRunProfiles().length},a.selectedRunProfileId=function(){return this._ensureRunProfilesState().selectedProfileId??null},a.selectedRunProfile=function(){let o=this._ensureRunProfilesState();return o.profiles.find(e=>e.id===o.selectedProfileId)??null},a.selectRunProfile=function(o){let e=this._ensureRunProfilesState();e.selectedProfileId=o?String(o):null},a.appliedRunProfileId=function(){return this._ensureRunProfilesState().appliedProfileId??null},a.setAppliedRunProfile=function(o){this._ensureRunProfilesState().appliedProfileId=o?String(o):null},a.clearAppliedRunProfile=function(){this._ensureRunProfilesState().appliedProfileId=null},a.pendingStepRunProfileId=function(){let o=this._ensureRunProfilesState(),e=o.appliedProfileId;return e&&o.profiles.find(r=>r.id===e)?.has_stops?e:null},a.isSteppedPreviewCollapsed=function(){return!!this._ensureRunProfilesState().steppedPreviewCollapsed},a.toggleSteppedPreviewCollapsed=function(){let o=this._ensureRunProfilesState();o.steppedPreviewCollapsed=!o.steppedPreviewCollapsed},a.openNewRunProfileEditor=function(){let o=this._ensureRunProfilesState();o.editorOpen=!0,o.editorMode="new",o.editorProfileId=null,o.draft=this._emptyRunProfileDraft()},a.openSelectedRunProfileEditor=function(){let o=this._ensureRunProfilesState(),e=this.selectedRunProfile();e&&(o.editorOpen=!0,o.editorMode="edit",o.editorProfileId=e.id,o.draft={name:e.name,expose_as_button:!!e.expose_as_button,strict_order:!!e.strict_order,steps:this._cloneRunProfileSteps(e.steps),stepsExpanded:!!e.has_charge_steps})},a.closeRunProfileEditor=function(){let o=this._ensureRunProfilesState();o.editorOpen=!1,o.editorMode="new",o.editorProfileId=null,o.draft=this._emptyRunProfileDraft()},a.isRunProfileEditorOpen=function(){return this._ensureRunProfilesState().editorOpen===!0},a.runProfileEditorMode=function(){return this._ensureRunProfilesState().editorMode??"new"},a.runProfileDraft=function(){return this._ensureRunProfilesState().draft},a.updateRunProfileDraft=function(o,e){let t=this._ensureRunProfilesState();if(o==="expose_as_button"){t.draft={...t.draft,expose_as_button:!!e};return}t.draft={...t.draft,[o]:e}},a.runProfileDraftSteps=function(){let o=this._ensureRunProfilesState().draft;return Array.isArray(o.steps)?o.steps:[]},a.isDraftStepsExpanded=function(){return!!this._ensureRunProfilesState().draft.stepsExpanded},a._setDraftSteps=function(o){let e=this._ensureRunProfilesState();e.draft={...e.draft,steps:Array.isArray(o)?o:[]}},a.expandDraftSteps=function(){let o=this._ensureRunProfilesState();o.draft={...o.draft,stepsExpanded:!0}},a.addDraftChargeStep=function(o=95){let e=this.runProfileDraftSteps(),t=bn(e,Math.max(0,e.length-1),o);return this.expandDraftSteps(),t.length===e.length?!1:(this._setDraftSteps(t),!0)},a.addDraftWaitStep=function(o=aa){let e=this.runProfileDraftSteps(),t=Sn(e,Math.max(0,e.length-1),o);return this.expandDraftSteps(),t.length===e.length?!1:(this._setDraftSteps(t),!0)},a.setDraftWaitMinutes=function(o,e){this._setDraftSteps(xn(this.runProfileDraftSteps(),o,e))},a.removeDraftStep=function(o){this._setDraftSteps(yn(this.runProfileDraftSteps(),o))},a.setDraftChargeTarget=function(o,e){this._setDraftSteps(wn(this.runProfileDraftSteps(),o,e))},a.moveDraftStep=function(o,e){let t=Number(o);this._setDraftSteps(gn(this.runProfileDraftSteps(),t,t+Number(e)))},a.captureCurrentRoomsAsDraftGroup=function(){let o=this.getRoomsForActiveMap?.()??[],e=Wa(o);return e.rooms.length?(this._setDraftSteps([...this.runProfileDraftSteps(),e]),this.expandDraftSteps(),!0):!1},a._declaredCleanModeValue=function(o){let e=this.adapterOptionsFor?.("clean_mode")??[];for(let t of e){let r=t&&typeof t=="object"?t.value:t;if(r!=null&&ft(r)===o)return String(r)}return null},a.captureVacThenMopAsDraftGroups=function(){let o=this.getRoomsForActiveMap?.()??[],e=Wa(o);if(!e.rooms.length)return"no_rooms";let t=this._declaredCleanModeValue("vacuum"),r=this._declaredCleanModeValue("mop");if(!t||!r)return"no_mop_mode";let n=i=>({type:"room_group",rooms:e.rooms.map(s=>({...s,clean_mode:i}))});return this._setDraftSteps([...this.runProfileDraftSteps(),n(t),n(r)]),this.expandDraftSteps(),!0},a.canVacThenMop=function(){return!!(this._declaredCleanModeValue("vacuum")&&this._declaredCleanModeValue("mop"))}}function En(a){a.savedZones=function(){return this._savedZonesLibrary??this._mapSegmentsData?.saved_zones??[]},a.queueZonePickerOpen=function(){return!!this._queueZonePickerOpen},a.openQueueZonePicker=function(){this._queueZonePickerOpen=!0,this._queueZonePickerSel=new Set},a.closeQueueZonePicker=function(){this._queueZonePickerOpen=!1,this._queueZonePickerSel=new Set},a.toggleQueueZonePick=function(o){let e=this._queueZonePickerSel??(this._queueZonePickerSel=new Set),t=String(o);e.has(t)?e.delete(t):e.add(t)},a.isQueueZonePicked=function(o){return!!(this._queueZonePickerSel&&this._queueZonePickerSel.has(String(o)))},a.queueZonePickerSelected=function(){return Array.from(this._queueZonePickerSel??[])},a.setSavedZonesLibrary=function(o){if(this._savedZonesLibrary=Array.isArray(o)?o:[],this._savedZoneSelection&&this._savedZoneSelection.size){let e=new Set(this._savedZonesLibrary.map(t=>String(t.id)));for(let t of[...this._savedZoneSelection])e.has(t)||this._savedZoneSelection.delete(t)}},a.isSavedZoneSelected=function(o){return!!this._savedZoneSelection&&this._savedZoneSelection.has(String(o))},a.toggleSavedZoneSelection=function(o){this._savedZoneSelection||(this._savedZoneSelection=new Set);let e=String(o);this._savedZoneSelection.has(e)?this._savedZoneSelection.delete(e):this._savedZoneSelection.add(e)},a.clearSavedZoneSelection=function(){this._savedZoneSelection=new Set},a.selectedSavedZoneIds=function(){if(!this._savedZoneSelection||!this._savedZoneSelection.size)return[];let o=this._savedZoneSelection;return this.savedZones().map(e=>String(e.id)).filter(e=>o.has(e))},a.selectedSavedZoneCount=function(){return this.selectedSavedZoneIds().length},a.savedZonesCollapsed=function(){return this._savedZonesCollapsed??!1},a.setSavedZonesCollapsed=function(o){this._savedZonesCollapsed=!!o},a.savedZonesGrouped=function(){let o=this.savedZones();if(!o.length)return[];let e=this.getRoomsForActiveMap?.()??[],t=new Map(e.map(s=>[String(s.room_id),s])),r=new Map,n=[];for(let s of o){let c=s?.room_number==null?null:String(s.room_number);c!=null&&t.has(c)?(r.has(c)||r.set(c,[]),r.get(c).push(s)):n.push(s)}let i=[];for(let s of e){let c=String(s.room_id);r.has(c)&&i.push({room_id:s.room_id,name:s.name,zones:r.get(c)})}return n.length&&i.push({room_id:null,name:null,zones:n}),i}}var sc=0;function Rn(a){a._ensureToastsState=function(){return this._toastsState||(this._toastsState={items:[]}),this._toastsState},a.pushToast=function(o,e={}){let t=this._ensureToastsState(),r=`toast-${++sc}`,n=["success","error","info"].includes(e.kind)?e.kind:"success",i=Number.isFinite(e.ttl)?Math.max(1e3,e.ttl):3500;return t.items.push({id:r,message:String(o??""),kind:n,expiresAt:Date.now()+i}),r},a.dismissToast=function(o){let e=this._ensureToastsState();e.items=e.items.filter(t=>t.id!==o)},a.activeToasts=function(){let o=this._ensureToastsState(),e=Date.now(),t=o.items.filter(r=>r.expiresAt>e);return t.length!==o.items.length&&(o.items=t),t}}var oa=class{constructor(o){this.card=o}sync(o){return this.card=o,this}t(o,e){return this.card?._renderers?.t?.(o,e)??o}tRaw(o,e){return this.card?._renderers?.tRaw?.(o,e)??o}esc(o){return this.card?._renderers?.escapeHtml?.(o)??String(o??"")}};var cc={opendyslexic:new Set(["cs","de","en","es","fr","id","it","nl","pl","pt","ru","tr"])},md=new Set(Object.keys(cc));var lc="/eufy_vacuum/fonts",ra=[{id:"opendyslexic",family:"OpenDyslexic",stack:'"OpenDyslexic", var(--paper-font-body1_-_font-family, sans-serif)',faces:[{file:"OpenDyslexic-Regular.woff2",weight:400},{file:"OpenDyslexic-Bold.woff2",weight:700}]}],pd=[{id:"system",label:"System UI",stack:'system-ui, "Segoe UI", Roboto, sans-serif'},{id:"ha",label:"Home Assistant",stack:"var(--paper-font-body1_-_font-family, sans-serif)"},{id:"georgia",label:"Georgia",stack:'Georgia, "Times New Roman", serif'},{id:"mono",label:"Consolas",stack:'ui-monospace, Consolas, "Cascadia Mono", monospace'},...ra.map(a=>({id:a.id,label:a.family,stack:a.stack}))],Tn=ra.map(a=>a.faces.map(o=>`
  @font-face {
    font-family: "${a.family}";
    src: url("${lc}/${o.file}") format("woff2");
    font-weight: ${o.weight};
    font-style: normal;
    font-display: swap;
  }
`).join("")).join("");function dc(a){return uc(ra,a)}function uc(a,o){return a.map(e=>`
  ${o(e.id)} {
    --evcc-a11y-font-family: ${e.stack};
  }
`).join("")}var An="eufy-vacuum-font-faces";function Mn(a=globalThis.document){if(!a||!a.head||a.getElementById(An))return;let o=a.createElement("style");o.id=An,o.textContent=Tn,a.head.appendChild(o)}var hd=`
  ${Tn}

  /* The override \u2014 one generated rule per FONT_DEFS entry, set on the shell
     ROOT. A SEPARATE token, deliberately not --evcc-font-family: the theme's
     Font Family token is written INLINE by applyDynamicTheme and inline beats
     any sheet rule \u2014 so instead of fighting the cascade, precedence lives in
     the fallback chain. Every font-family read is
       var(--evcc-a11y-font-family, var(--evcc-font-family, \u2026))
     \u2014 accessibility first, theme second, HA default last. Unset (default, and
     every non-verified locale via the glyph-coverage gate) it falls straight
     through to the theme (live:FONT-1 remainder #2, 2026-08-06).

     Each stack stays a real fallback CHAIN. A glyph the font lacks \u2014 a
     Cyrillic room name the user typed, a CJK label \u2014 falls through to the
     theme font rather than rendering as tofu. That is required robustness:
     the coverage gate promises the card's own translated CHROME renders in
     the font, never that arbitrary user data does. */
  ${dc(a=>`:host([data-evcc-font="${a}"]),
  [data-evcc-font="${a}"]`)}

  /* FORM CONTROLS DO NOT INHERIT FONTS. input/select/textarea/button default
     to the UA font, so without this every text box ignores the selected
     typeface (and the theme font) \u2014 found live: the theme-search placeholder
     rendered the system font under OpenDyslexic. Element-level specificity, so
     any feature rule that sets its own font still wins. */
  input, textarea, select, button {
    font-family: inherit;
  }

  /* The picker's own option renders IN the font it offers, so the user can see
     what they are choosing before choosing it \u2014 the one place the font must
     apply regardless of the current setting. Not the token: this option must
     stay in its own face even while the card is on the default. Generated per
     FONT_DEFS entry as .evcc-font-sample-<id>. */
  ${ra.map(a=>`
  .evcc-font-sample-${a.id} {
    font-family: ${a.stack};
  }
`).join("")}
`;var Ee={ROOMS:"rooms",MAINTENANCE:"maintenance",BASE_STATION:"base_station",METRICS:"metrics",LEARNING_REVIEW:"learning_review",ROOM_RULES:"room_rules",THEME:"theme",MAPPING_ARCHIVE:"mapping",MAP_CONFIG:"map_config",SETUP:"setup"},Rd=[Ee.ROOMS,Ee.MAINTENANCE,Ee.BASE_STATION,Ee.METRICS,Ee.LEARNING_REVIEW,Ee.ROOM_RULES,Ee.THEME,Ee.MAP_CONFIG,Ee.SETUP];function Cn(a,o,e,t){let r=a|0,n=o|0,i=Math.max(0,r*n),s=new Uint8ClampedArray(i*4),c=e?.[0]??0,d=e?.[1]??0,l=e?.[2]??0;for(let m=0;m<i;m++){let u=m*4;s[u]=c,s[u+1]=d,s[u+2]=l,s[u+3]=255}for(let m of t||[]){let u=m?.lum;if(!u||u.length<i)continue;let _=m.color?.[0]??0,h=m.color?.[1]??0,f=m.color?.[2]??0,v=Math.max(0,Math.min(1,m.opacity??1));if(!(v<=0))for(let b=0;b<i;b++){let y=u[b]/255*v;if(y<=0)continue;let w=b*4,S=1-y;s[w]=_*y+s[w]*S,s[w+1]=h*y+s[w+1]*S,s[w+2]=f*y+s[w+2]*S}}return{width:r,height:n,data:s}}var In=.05,qa=.02,Ya=2,Ln=.05,_c=2048,pc={marble:.05,tile:.05,wood:.05,concrete:.16,granite_light:.05,carpet_low:.09,carpet_high:.09};function Pn(a){a._liveMapDims=function(e){if(!e||typeof e.querySelectorAll!="function")return null;for(let t of e.querySelectorAll(".evcc-map-image")){let r=t.naturalWidth||t.width||0,n=t.naturalHeight||t.height||0;if(r>0&&n>0)return{width:r,height:n}}return null},a._bindMap=function(){let e=this.card.shadowRoot;if(!e)return;this._bindMapViewToggle(e),this._bindMapPolygons(e),this._bindMapTooltip(e),this._bindMapChips(e),this._bindMapConfigEntry(e),this._bindMapConfig(e),this._bindMapZoomPan(e),this._bindMapSwitch(),this._bindMapAnimal(e),this._bindAreaLabelDrag(e),this._bindRoomNameDrag(e),this._bindFurnishedArt(e),this._bindMapAnimalSelect(e),this._bindMapLayersPanel(e),this._bindMapRenderToggle(e),this._bindMapRenderCanvas(e),this._bindSelectionScrim(e),(this.card._view===Ee.MAP_CONFIG||this.card._state.isMapViewActive?.())&&this._ensureMapSegments()},a._bindMapLayersPanel=function(e){e.querySelectorAll("[data-action='toggle-map-overlay']").forEach(t=>{this.card._on(t,"change",()=>{let r=t.dataset.layer;r&&(this.card._actions.setMapOverlayVisibility(r,t.checked).then(()=>this.card._scheduleRender()).catch(n=>{console.error("[eufy-vacuum-command-center] Overlay toggle failed:",n),this.card._state.clearOverlayVisibilityOptimistic?.(r),this.card._scheduleRender()}),this.card._scheduleRender())})}),e.querySelectorAll("[data-action='toggle-hide-draw']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.setHideDrawMode?.(!(this.card._state.hideDrawMode?.()??!1)),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='delete-hidden-region']").forEach(t=>{this.card._on(t,"click",r=>{r.stopPropagation();let n=Number(t.dataset.index),i=this.card._state.hiddenRegions?.()??[];if(!Number.isInteger(n)||n<0||n>=i.length)return;let s=i.filter((c,d)=>d!==n);this.card._actions?.setHiddenRegions?.(s),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='clear-hidden-regions']").forEach(t=>{this.card._on(t,"click",()=>{this.card._actions?.setHiddenRegions?.([]),this.card._scheduleRender()})})},a._bindMapRenderToggle=function(e){e.querySelectorAll("[data-action='toggle-va-render']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleUseVaRender?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='toggle-floor-texture']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleUseFloorTexture?.(),this.card._scheduleRender()})})},a._bindMapRenderCanvas=function(e){let t=this.card._state;if(!(t.supportsVaRender?.()&&t.overlaysAligned?.()))return;let r=t.activeMapId?.()??null;t.mapRenderData?.()&&this._renderDataMapId!=null&&this._renderDataMapId!==r&&t.setMapRenderData?.(null);let n=t.mapRenderData?.();if(!n&&!this._vaRenderFetching){this._vaRenderFetching=!0,this._renderDataMapId=r,this.card._actions.getMapRenderData().then(c=>{t.setMapRenderData?.(c&&typeof c=="object"?c:{present:!1,reason:"fetch_failed"}),this.card._scheduleRender()}).catch(c=>{console.error("[eufy-vacuum-command-center] map render fetch failed:",c),t.setMapRenderData?.({present:!1,reason:"fetch_failed"})}).finally(()=>{this._vaRenderFetching=!1});return}let i=e.querySelector("canvas.evcc-map-render-canvas");if(!i||!n||!n.present)return;let s=t.isFloorRenderActive?.()??!1;try{if(s)this._drawVaFloorRender(i,n),i._evccDrawnKey=`${n.version}|floor`;else{let c=`${n.version}|flat`;if(i._evccDrawnKey===c)return;this._drawVaRender(i,n),i._evccDrawnKey=c}}catch(c){console.error("[eufy-vacuum-command-center] map render draw failed:",c)}},a._bindSelectionScrim=function(e){let t=this.card._state,r=e.querySelector("canvas.evcc-map-selection-canvas");if(!r)return;let n=t.mapRenderData?.();if(!n||!n.present)return;let i=n.width|0,s=n.height|0;if(i<=0||s<=0)return;let c=r.dataset.selKey||"",d=this._scrimCache;if(!d||d.key!==c||d.w!==i||d.h!==s){let m=t._roomRasterBin?.(n);if(!m)return;let u=new Set((t.getRoomsForActiveMap?.()??[]).filter(M=>M.enabled).map(M=>Number(M.id))),_=r.getContext("2d");if(!_)return;let h=_.createImageData(i,s),f=h.data,v=n.ro_width|0,b=n.ro_height|0,y=n.ro_dx|0,w=n.ro_dy|0,S=n.rid_shift|0,k=n.catch_all_rid|0,x=n.flip_y!==!1;for(let M=0;M<s;M++)for(let F=0;F<i;F++){let N=F-y,I=M-w;if(N<0||N>=v||I<0||I>=b)continue;let G=I*v+N;if(G>=m.length)continue;let O=m.charCodeAt(G)>>S;if(!(O>0&&O<k)||u.has(O))continue;let ne=((x?s-1-M:M)*i+F)*4;f[ne]=8,f[ne+1]=10,f[ne+2]=14,f[ne+3]=168}d={key:c,w:i,h:s,img:h},this._scrimCache=d}r.width=i,r.height=s;let l=r.getContext("2d");l&&l.putImageData(d.img,0,0)},a._drawVaRender=function(e,t){let r=t.width|0,n=t.height|0;if(r<=0||n<=0)return;e.width=r,e.height=n;let i=e.getContext("2d");if(!i)return;let s=[];for(let b=0;b<Ie;b++)s[b]=za(b,e);let c=s.map(b=>b.join(",")).join("|"),l=this.card._state?.getRoomsForActiveMap?.()??[],m=b=>String(b??"").trim().toLowerCase(),u=new Map;for(let b of l){let y=sr(b.color);y&&b.name!=null&&u.set(m(b.name),y)}let _=[],h=t&&t.room_names||{};for(let b of Object.keys(h)){let y=u.get(m(h[b])),w=Number(b);y&&Number.isFinite(w)&&(_[w]=y)}let f=_.map((b,y)=>b?`${y}:${b.join(",")}`:null).filter(Boolean).join("|"),v=this._vaImageCache;if(!v||v.version!==t.version||v.w!==r||v.h!==n||v.paletteSig!==c||v.overrideSig!==f){let b=i.createImageData(r,n),y=b.data,w=atob(t.room_pixels||""),S=t.ro_width|0,k=t.ro_height|0,x=t.ro_dx|0,M=t.ro_dy|0,F=t.rid_shift|0,N=t.catch_all_rid|0,I=t.flip_y!==!1;for(let G=0;G<k;G++){let O=G*S;for(let X=0;X<S;X++){let ne=O+X;if(ne>=w.length)break;let ae=w.charCodeAt(ne)>>F;if(!(ae>0&&ae<N))continue;let T=X+x,A=G+M;if(T<0||T>=r||A<0||A>=n)continue;let U=((I?n-1-A:A)*r+T)*4,V=_[ae]||s[((ae-1)%Ie+Ie)%Ie];y[U]=V[0],y[U+1]=V[1],y[U+2]=V[2],y[U+3]=255}}v={version:t.version,w:r,h:n,paletteSig:c,overrideSig:f,img:b},this._vaImageCache=v}i.putImageData(v.img,0,0)},a._drawVaFloorRender=function(e,t){let r=t.width|0,n=t.height|0;if(r<=0||n<=0)return;let i=this.card._state,s=i?.getRoomsForActiveMap?.()??[],c=T=>String(T??"").trim().toLowerCase(),d=new Map;for(let T of s){let A=et({floor_type:T?.floor_type??T?.floorType??"",carpet_type:T?.carpet_type??T?.carpetType??"",floor_material:T?.floor_material??T?.floorMaterial??""}),C=i?.floorRotDraft?.(T?.id??T?.room_id),U=ht(C??(Number(T?.floor_rotation??T?.floorRotation??0)||0)),D=i?.floorFitDraft?.(T?.id??T?.room_id)??T?.floor_fit??T?.floorFit,ee={tx:0,ty:0,scale:1,...tt(D)},le=`${ee.tx.toFixed(4)},${ee.ty.toFixed(4)},${ee.scale.toFixed(4)}`;A&&T.name!=null&&d.set(c(T.name),{ft:A,rotate:U,place:ee,placeSig:le,key:`${A}|${U}`})}let l=[],m=t&&t.room_names||{};for(let T of Object.keys(m)){let A=d.get(c(m[T])),C=Number(T);A&&Number.isFinite(C)&&(l[C]=A)}let u=pr(r,n),_=r*u,h=n*u;e.width=_,e.height=h;let f=e.getContext("2d");if(!f)return;let v=[];for(let T=0;T<Ie;T++)v[T]=za(T,e);let b=v.map(T=>T.join(",")).join("|"),y=T=>v[((T-1)%Ie+Ie)%Ie],w=new Int16Array(r*n);{let T=atob(t.room_pixels||""),A=t.ro_width|0,C=t.ro_height|0,U=t.ro_dx|0,V=t.ro_dy|0,D=t.rid_shift|0,ee=t.catch_all_rid|0,le=t.flip_y!==!1;for(let ie=0;ie<C;ie++){let me=ie*A;for(let he=0;he<A;he++){let fe=me+he;if(fe>=T.length)break;let de=T.charCodeAt(fe)>>D;if(!(de>0&&de<ee))continue;let we=he+U,Le=ie+V;if(we<0||we>=r||Le<0||Le>=n)continue;let J=le?n-1-Le:Le;w[J*r+we]=de}}}let S=[];for(let T=0;T<n;T++){let A=T*r;for(let C=0;C<r;C++){let U=w[A+C];if(U<=0)continue;let V=S[U];if(!V){S[U]={x0:C,y0:T,x1:C,y1:T};continue}C<V.x0?V.x0=C:C>V.x1&&(V.x1=C),T>V.y1&&(V.y1=T)}}let k=T=>{let A=(T.x1-T.x0+1)*u,C=(T.y1-T.y0+1)*u,U=Math.round(A*Ln),V=Math.round(C*Ln),D=Math.max(0,T.x0*u-U),ee=Math.max(0,T.y0*u-V);return{x:D,y:ee,w:Math.max(1,Math.min(_-D,A+2*U)),h:Math.max(1,Math.min(h-ee,C+2*V)),rx:T.x0*u-D,ry:T.y0*u-ee,rw:A,rh:C}},x=new Map,M=[];for(let T=0;T<l.length;T++){let A=l[T];if(!A||A.ft==="default"||!Mt(A.ft))continue;let C;if(ea(Se[A.ft]))C={key:A.key,ft:A.ft,rotate:A.rotate,fit:null};else{let V=S[T];if(!V)continue;let D=k(V);C={key:`${A.key}@${D.x},${D.y},${D.w},${D.h}+${A.placeSig}`,ft:A.ft,rotate:A.rotate,fit:D,place:A.place}}let U=x.get(C.key);U?C=U:x.set(C.key,C),M[T]=C}let F=[...x.values()],N=Number(t.res_m),I=Number.isFinite(N)&&N>0?N/u:null,{ready:G,texSig:O}=this._ensureFloorTextures(F,_,h,e,I),X=Array.from(M,T=>T?T.key:"").join(","),ne=`${t.version}|${_}x${h}|${b}|${X}|${O}`,ae=this._vaFloorImageCache;if(!ae||ae.key!==ne){let T=f.createImageData(_,h),A=T.data;for(let C=0;C<h;C++){let V=(C/u|0)*r,D=C*_;for(let ee=0;ee<_;ee++){let le=w[V+(ee/u|0)];if(le<=0)continue;let ie=(D+ee)*4,me=M[le],he=me?G.get(me.key):null,fe=-1;if(he)if(!me.fit)fe=ie;else{let de=ee-me.fit.x,we=C-me.fit.y;de>=0&&we>=0&&de<me.fit.w&&we<me.fit.h&&(fe=(we*me.fit.w+de)*4)}if(fe>=0)A[ie]=he.data[fe],A[ie+1]=he.data[fe+1],A[ie+2]=he.data[fe+2],A[ie+3]=255;else{let de=y(le);A[ie]=de[0],A[ie+1]=de[1],A[ie+2]=de[2],A[ie+3]=255}}}ae={key:ne,img:T},this._vaFloorImageCache=ae}f.putImageData(ae.img,0,0)},a._ensureFloorTextures=function(e,t,r,n,i){this._floorMaskCache=this._floorMaskCache||new Map,this._floorMaskPending=this._floorMaskPending||new Set,this._floorTexCache=this._floorTexCache||new Map;let s=new Map,c=[];for(let d of e){let l=d.ft,m=d.rotate,u=d.fit?d.fit.w:t,_=d.fit?d.fit.h:r,h=d.fit?{...d.fit,...d.place}:null,f=Se[l];if(!f||!Array.isArray(f.layers)||!f.layers.length)continue;let v=this._resolveFloorScale(l,n,i),b=m||this._resolveFloorRotation(l,n),y=f.layers.map(O=>({url:String(O.url),color:this._resolveFloorColor(O.colorToken,O.colorDefault,n),opacity:this._resolveFloorOpacity(O.opacityToken,O.opacityDefault,n),scale:this._resolveLayerScale(O.mapScale,v,O.sampleM,i)})),w=y.map(O=>`${O.color.join(",")}:${O.opacity}`).join("|"),S=d.fit?`fit:${d.key.slice(d.key.indexOf("@"))}`:y.map(O=>O.scale).join(","),k=`${l}|${u}x${_}|${S}|${b}|${w}`,x=this._floorTexCache.get(k);if(x){s.set(d.key,x),c.push(k);continue}let M=[],F=!0;for(let O of y){let X=`${O.url}|${u}x${_}|${d.fit?S:O.scale}|${b}`,ne=this._floorMaskCache.get(X);if(ne){M.push(ne);continue}F=!1,this._floorMaskPending.has(X)||(this._floorMaskPending.add(X),this._enqueueMaskDecode(O.url,u,_,O.scale,b,h).then(ae=>{this._floorMaskCache.set(X,ae||new Uint8ClampedArray(u*_))}).catch(()=>{this._floorMaskCache.set(X,new Uint8ClampedArray(u*_))}).finally(()=>{this._floorMaskPending.delete(X),this.card._scheduleRender?.()}))}if(!F)continue;let N=f.layers.findIndex(O=>O.role==="base"),I=y[N>=0?N:0].color,G=Cn(u,_,I,y.map((O,X)=>({lum:M[X],color:O.color,opacity:O.opacity*(Number.isFinite(O.color?.[3])?O.color[3]:1)})));this._floorTexCache.set(k,G),s.set(d.key,G),c.push(k)}return{ready:s,texSig:c.sort().join("|")}},a._decodeMaskLum=async function(e,t,r,n=In,i=0,s=!1){if(typeof document>"u")return null;let c=4,d;for(let l=0;l<c;l++){let m=null;try{let u;if(typeof createImageBitmap=="function"&&typeof fetch=="function"){let y=await fetch(e,{cache:"force-cache"});if(!y.ok)throw new Error("HTTP "+y.status);m=await createImageBitmap(await y.blob()),u=m}else if(typeof Image=="function"){let y=new Image;y.decoding="async",y.src=e,await y.decode(),u=y}else return null;let _=document.createElement("canvas");_.width=t,_.height=r;let h=_.getContext("2d",{willReadFrequently:!0});if(!h)return null;if(s){let y=u.width||u.naturalWidth||0,w=u.height||u.naturalHeight||0,S=hr({W:t,H:r,sw:y,sh:w,rx:s.rx,ry:s.ry,rw:s.rw,rh:s.rh,rad:(i||0)*Math.PI/180,scale:s.scale,tx:s.tx,ty:s.ty});if(!S)return null;h.save(),h.translate(S.cx,S.cy);let k=(i||0)*Math.PI/180;k&&h.rotate(k),(S.panX||S.panY)&&h.translate(S.panX,S.panY),h.drawImage(u,-S.dw/2,-S.dh/2,S.dw,S.dh),h.restore()}else{let y=h.createPattern(u,"repeat");if(!y)return null;if(typeof y.setTransform=="function"&&typeof DOMMatrix=="function")try{let w=(i||0)*Math.PI/180,S=Math.cos(w)*n,k=Math.sin(w)*n;y.setTransform(new DOMMatrix([S,k,-k,S,0,0]))}catch{}h.fillStyle=y,h.fillRect(0,0,t,r)}let f=h.getImageData(0,0,t,r).data,v=t*r,b=new Uint8ClampedArray(v);for(let y=0;y<v;y++){let w=y*4;b[y]=f[w]*.299+f[w+1]*.587+f[w+2]*.114}return b}catch(u){d=u,l<c-1&&await new Promise(_=>setTimeout(_,70*(l+1)))}finally{if(m&&typeof m.close=="function")try{m.close()}catch{}}}throw d||new Error("decode failed")},a._enqueueMaskDecode=function(e,t,r,n,i=0,s=!1){return this._maskDecodeQueue||(this._maskDecodeQueue=[],this._maskDecodeActive=0),new Promise((c,d)=>{this._maskDecodeQueue.push({url:e,W:t,H:r,scale:n,rotate:i,fit:s,resolve:c,reject:d}),this._pumpMaskDecodeQueue()})},a._pumpMaskDecodeQueue=function(){for(;this._maskDecodeActive<3&&this._maskDecodeQueue.length;){let t=this._maskDecodeQueue.shift();this._maskDecodeActive++,this._decodeMaskLum(t.url,t.W,t.H,t.scale,t.rotate,t.fit).then(t.resolve,t.reject).finally(()=>{this._maskDecodeActive--,this._pumpMaskDecodeQueue()})}},a._parseCssColor=function(e){if(e==null||e==="")return null;let t=this._colorScratchCtx;if(!t){if(typeof document>"u")return null;try{let r=document.createElement("canvas");r.width=1,r.height=1,t=r.getContext("2d",{willReadFrequently:!0})}catch{return null}this._colorScratchCtx=t}if(!t)return null;try{t.fillStyle="#000",t.fillStyle=String(e),t.fillRect(0,0,1,1);let r=t.getImageData(0,0,1,1).data;return[r[0],r[1],r[2],r[3]/255]}catch{return null}},a._floorColorProbe=function(e){let t=e&&e.parentNode;if(!t||typeof document>"u")return null;let r=this._floorColorProbeEl;if(!r||r.parentNode!==t){if(r&&r.parentNode)try{r.parentNode.removeChild(r)}catch{}r=document.createElement("span"),r.setAttribute("aria-hidden","true"),r.style.cssText="position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";try{t.appendChild(r)}catch{return null}this._floorColorProbeEl=r}return r},a._resolveFloorColor=function(e,t,r){try{let n=this._floorColorProbe(r);if(n&&typeof getComputedStyle=="function"){let s=getComputedStyle(n).getPropertyValue(e).trim()||t;n.style.color="",n.style.color=s;let c=n.style.color?getComputedStyle(n).color:"";if(c){let d=this._parseCssColor(c);if(d)return d}}}catch{}return this._parseCssColor(t)||[128,128,128,1]},a._resolveFloorOpacity=function(e,t,r){try{let i=this._floorColorProbe(r);if(i&&typeof getComputedStyle=="function"){let c=getComputedStyle(i).getPropertyValue(e).trim()||t;i.style.opacity="",i.style.opacity=c;let d=i.style.opacity?getComputedStyle(i).opacity:"";i.style.opacity="";let l=parseFloat(d);if(Number.isFinite(l))return Math.max(0,Math.min(1,l))}}catch{}let n=parseFloat(t);return Number.isFinite(n)?Math.max(0,Math.min(1,n)):1};function o(e,t,r){let n=String(t),i=n.replace(/_/g,"-"),s=getComputedStyle(e);for(let c of i===n?[n]:[n,i]){let d=s.getPropertyValue(`--evcc-floor-${c}-${r}`).trim();if(d)return d}return""}a._scaleFromSampleM=function(e,t){if(!(typeof e=="number"&&e>0)||!(typeof t=="number"&&t>0))return null;let r=e/(_c*t);return Number.isFinite(r)?Math.max(qa,Math.min(Ya,r)):null},a._resolveFloorSampleM=function(e,t){let r=Se[e]?.sampleM;try{if(t&&typeof getComputedStyle=="function"){let n=o(t,e,"sample-m");if(n){let i=parseFloat(n);Number.isFinite(i)&&i>0&&(r=i)}}}catch{}return typeof r=="number"&&r>0?r:null},a._resolveFloorScale=function(e,t,r){let n=this._scaleFromSampleM(this._resolveFloorSampleM(e,t),r);typeof n=="number"&&n>0||(n=Se[e]?.mapScale),typeof n=="number"&&n>0||(n=pc[e]),typeof n=="number"&&n>0||(n=In);try{if(t&&typeof getComputedStyle=="function"){let i=o(t,e,"map-scale");if(i){let s=parseFloat(i);Number.isFinite(s)&&s>0&&(n=s)}}}catch{}return Math.max(qa,Math.min(Ya,n))},a._resolveLayerScale=function(e,t,r,n){let i=this._scaleFromSampleM(r,n);return i!==null?i:typeof e=="number"&&e>0?Math.max(qa,Math.min(Ya,e)):t},a._resolveFloorRotation=function(e,t){let r=0;try{if(t&&typeof getComputedStyle=="function"){let n=o(t,e,"map-rotate")||getComputedStyle(t).getPropertyValue("--evcc-floor-texture-map-rotate").trim();if(n){let i=parseFloat(n);Number.isFinite(i)&&(r=i)}}}catch{}return ht(r)},a._bindMapViewToggle=function(e){e.querySelectorAll("[data-action='set-map-view']").forEach(t=>{this.card._on(t,"click",()=>{let r=t.dataset.mapView==="true";this.card._state.setMapViewActive(r),r&&(this._syncSegmentsFromRooms(),this._ensureMapSegments()),this.card._scheduleRender()})})},a._syncSegmentsFromRooms=function(){if(!this.card._state.mapSegments().length)return;let e=this.card._state.getRoomsForActiveMap?.()??[];this.card._state.clearSegmentSelection(),[...e].filter(t=>t.enabled).sort((t,r)=>(t.order??0)-(r.order??0)).forEach(t=>this.card._state.enableSegmentForRoom(t.id))},a._bindMapPolygons=function(e){e.querySelectorAll("[data-action='toggle-segment']").forEach(t=>{let r=null;this.card._on(t,"click",n=>{if(this.card._state.zoneDrawMode?.()||this.card._state.gotoMode?.())return;if(n.stopPropagation(),this.card._mapDragOccurred){this.card._mapDragOccurred=!1;return}let i=t.dataset.segmentId;if(!i)return;if(r){clearTimeout(r),r=null;let c=this.card._state.getRoomsForActiveMap?.()??[],d=this.card._state.roomIdForSegment(i),l=d!=null?c.find(m=>String(m.id)===String(d)):null;l&&(this.card._state.openRoomEditor(l.mapId,l.id),this.card._scheduleRender());return}let s=this.card._state.isSegmentSelected(i);r=setTimeout(()=>{r=null,this.card._state.toggleSegmentSelected(i);let c=this.card._state.getRoomsForActiveMap?.()??[],d=this.card._state.roomIdForSegment(i),l=d!=null?c.find(m=>String(m.id)===String(d)):null;l&&this.card._actions.toggleRoomEnabled(l.mapId,l.id,s).then(()=>this.card._scheduleRender()).catch(m=>console.error("[eufy-vacuum-command-center] Room sync failed:",m)),this.card._scheduleRender()},220)})})},a._bindMapTooltip=function(e){let t=e.querySelector(".evcc-map-tooltip"),r=e.querySelector(".evcc-map-container");if(!t||!r)return;let n=(c,d)=>{let l=c.dataset.label??"",m=c.dataset.hint??"";t.replaceChildren();let u=document.createElement("span");if(u.className="evcc-map-tooltip-label",u.textContent=l,t.appendChild(u),m){let _=document.createElement("span");_.className="evcc-map-tooltip-hint",_.textContent=m,t.appendChild(_)}t.classList.add("evcc-map-tooltip--visible"),i(d)},i=c=>{let d=r.getBoundingClientRect(),l=c.clientX-d.left+14,m=c.clientY-d.top-t.offsetHeight-8;t.style.left=`${Math.min(l,d.width-t.offsetWidth-8)}px`,t.style.top=`${Math.max(8,m)}px`},s=()=>t.classList.remove("evcc-map-tooltip--visible");e.querySelectorAll("[data-action='toggle-segment']").forEach(c=>{this.card._on(c,"pointerenter",d=>n(c,d)),this.card._on(c,"pointermove",d=>i(d)),this.card._on(c,"pointerleave",s),this.card._on(c,"click",s)})},a._bindMapChips=function(e){e.querySelectorAll("[data-action='map-chip-activate']").forEach(t=>{let r=null;this.card._on(t,"click",n=>{n.stopPropagation();let i=t.dataset.roomId;if(i){if(r){clearTimeout(r),r=null;let c=(this.card._state.getRoomsForActiveMap?.()??[]).find(d=>String(d.id)===String(i));c&&(this.card._state.openRoomEditor(c.mapId,c.id),this.card._scheduleRender());return}r=setTimeout(()=>{r=null},220)}})})},a._bindMapConfigEntry=function(e){e.querySelectorAll("[data-action='open-map-config']").forEach(t=>{this.card._on(t,"click",()=>{this._ensureMapSegments(),this.card.setView(Ee.MAP_CONFIG)})})},a._bindMapConfig=function(e){e.querySelectorAll("[data-action='map-config-back']").forEach(l=>{this.card._on(l,"click",()=>{this.card.setView(Ee.ROOMS)})}),e.querySelectorAll("[data-action='config-select-segment']").forEach(l=>{this.card._on(l,"click",m=>{m.stopPropagation();let u=l.dataset.segmentId;if(!u)return;let _=this.card._state.configSelectedSegmentId();this.card._state.setConfigSelectedSegmentId(_===u?null:u),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='upload-map-variant']").forEach(l=>{this.card._on(l,"click",()=>{let m=l.dataset.variant,u=document.createElement("input");u.type="file",u.accept="image/png,image/jpeg,image/webp,image/bmp";let _=async()=>{u.removeEventListener("change",_);let h=u.files?.[0];if(!h)return;let v=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??this.card._state.mapSegmentsData()?.map_id??null;if(!v){this.card._state.setMapActionStatus({type:"upload",variant:m,status:"error",message:this.t("bind_map.no_active_map")}),this.card._scheduleRender();return}this.card._state.setMapActionStatus({type:"upload",variant:m,status:"busy"}),this.card._scheduleRender();try{let b=m.startsWith("custom"),y=await Nn(h,b?{maxDim:2048,allowDownscale:!0}:{allowDownscale:!1});if(!y)throw new Error(this.t("bind_map.could_not_prepare_image"));let w=y.base64,S={variant:m};if(b){let k=this.card._state.activeCustomLayoutId?.();k&&(S.layout_id=k)}await this.card._actions.uploadMapImage(v,w,S),m.startsWith("custom")||(this.card._state.setMapActionStatus({type:"analyze",variant:m,status:"busy"}),this.card._scheduleRender(),await this.card._actions.analyzeMapImage(v,{force_reanalyze:!0})),await this.card._actions.getMapSegments(v),this.card._state.clearMapActionStatus(),this.card._scheduleRender()}catch(b){console.error("[eufy-vacuum-command-center] Map upload failed:",b),this.card._state.setMapActionStatus({type:"upload",variant:m,status:"error",message:Fn(b,this.tRaw.bind(this))}),this.card._scheduleRender()}};u.addEventListener("change",_),u.click()})}),e.querySelectorAll("[data-action='delete-map-variant']").forEach(l=>{this.card._on(l,"click",async()=>{let m=l.dataset.variant,_=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??null;if(!(!m||!_)){if(!this.card._state.isMapVariantDeleteArmed?.(m)){this.card._state.armMapVariantDelete?.(m),this.card._scheduleRender();return}this.card._state.clearMapVariantDeleteArm?.(),this.card._state.setMapActionStatus?.({type:"delete",variant:m,status:"busy"}),this.card._scheduleRender();try{let h=await this.card._actions.deleteMapImage(_,m);await this.card._actions.getMapSegments(_),this.card._state.clearMapActionStatus?.();let f=h&&h.deleted!==!1;this.card.showToast?.(f?this.t("bind_map.variant_image_deleted",{variant:`${m.charAt(0).toUpperCase()}${m.slice(1)}`}):this.t("bind_map.could_not_delete_variant_image",{variant:m}),{kind:f?"success":"error"})}catch(h){console.error("[eufy-vacuum-command-center] deleteMapImage failed:",h),this.card._state.setMapActionStatus?.({type:"delete",variant:m,status:"error",message:h?.message??this.t("bind_map.delete_failed")}),this.card.showToast?.(this.t("bind_map.could_not_delete_variant_image",{variant:m}),{kind:"error"})}this.card._scheduleRender()}})}),e.querySelectorAll("[data-action='cancel-delete-map-variant']").forEach(l=>{this.card._on(l,"click",()=>{this.card._mapVariantDeleteArmTimer&&(clearTimeout(this.card._mapVariantDeleteArmTimer),this.card._mapVariantDeleteArmTimer=null),this.card._state.clearMapVariantDeleteArm?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='analyze-map']").forEach(l=>{this.card._on(l,"click",async()=>{let u=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??null;if(u){this.card._state.setMapActionStatus({type:"analyze",status:"busy"}),this.card._scheduleRender();try{await this.card._actions.analyzeMapImage(u,{force_reanalyze:!0}),await this.card._actions.getMapSegments(u),this.card._state.clearMapActionStatus(),this.card._scheduleRender()}catch(_){console.error("[eufy-vacuum-command-center] Map analysis failed:",_),this.card._state.setMapActionStatus({type:"analyze",status:"error",message:_?.message??this.t("bind_map.analysis_failed")}),this.card._scheduleRender()}}})}),e.querySelectorAll("[data-action='set-segmentation-mode']").forEach(l=>{this.card._on(l,"click",async()=>{let m=l.dataset.mode,u=this.card._state.mapSegmentsData()?.map_id??this.card._state.activeMapId?.()??null;if(!(!m||!u)&&this.card._state.segmentationMode?.()!==m)try{await this.card._actions.setSegmentationMode(u,m),await this.card._actions.getMapSegments(u),this.card._state.mapSegmentsData()&&this.card._scheduleRender()}catch(_){console.error("[eufy-vacuum-command-center] segmentation mode toggle failed:",_)}})});let t=()=>this.card._state.mapSegmentsData()?.map_id??this.card._state.activeMapId?.()??null;e.querySelectorAll("[data-action='set-active-custom-layout']").forEach(l=>{this.card._on(l,"click",async()=>{let m=t(),u=l.dataset.layoutId;if(!(!m||!u))try{await this.card._actions.setActiveCustomLayout(m,u),await this.card._actions.getMapSegments(m),this.card._scheduleRender()}catch(_){console.error("[eufy-vacuum-command-center] set active layout failed:",_)}})}),e.querySelectorAll("[data-action='select-or-create-live-layout']").forEach(l=>{this.card._on(l,"click",async()=>{let m=t();if(m)try{let u=(this.card._state.customLayouts?.()??[]).find(_=>_.backdrop_source==="live");u?await this.card._actions.setActiveCustomLayout(m,u.id):await this.card._actions.createCustomLayout(m,"Live map",{backdropSource:"live"}),await this.card._actions.getMapSegments(m),this.card._scheduleRender()}catch(u){console.error("[eufy-vacuum-command-center] live-map layout failed:",u)}})}),e.querySelectorAll("[data-action='open-new-layout']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.openNewLayoutEditor(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='open-rename-layout']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.openRenameLayoutEditor(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='cancel-layout-editor']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.closeLayoutEditor(),this.card._scheduleRender()})}),e.querySelectorAll("[data-layout-field='name']").forEach(l=>{this.card._on(l,"input",()=>{this.card._state.setLayoutDraftName(l.value)})}),e.querySelectorAll("[data-action='create-layout-save']").forEach(l=>{this.card._on(l,"click",async()=>{let m=t();if(!m)return;let u=(this.card._state.layoutDraftName?.()??"").trim();try{await this.card._actions.createCustomLayout(m,u),this.card._state.closeLayoutEditor(),await this.card._actions.getMapSegments(m),this.card._scheduleRender()}catch(_){console.error("[eufy-vacuum-command-center] create layout failed:",_)}})}),e.querySelectorAll("[data-action='rename-layout-save']").forEach(l=>{this.card._on(l,"click",async()=>{let m=t(),u=this.card._state.activeCustomLayoutId?.(),_=(this.card._state.layoutDraftName?.()??"").trim();if(!(!m||!u||!_))try{await this.card._actions.renameCustomLayout(m,u,_),this.card._state.closeLayoutEditor(),await this.card._actions.getMapSegments(m),this.card._scheduleRender()}catch(h){console.error("[eufy-vacuum-command-center] rename layout failed:",h)}})}),e.querySelectorAll("[data-action='delete-layout']").forEach(l=>{this.card._on(l,"click",async()=>{let m=t(),u=this.card._state.activeCustomLayoutId?.();if(!(!m||!u))try{await this.card._actions.deleteCustomLayout(m,u),await this.card._actions.getMapSegments(m),this.card._scheduleRender()}catch(_){console.error("[eufy-vacuum-command-center] delete layout failed:",_)}})}),e.querySelectorAll("[data-action='compose-add']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.addComposeShape(l.dataset.shapeType||"rect"),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-select']").forEach(l=>{this.card._on(l,"click",()=>{let m=l.dataset.shapeId,u=this.card._state.composeMergeFrom?.();u&&u!==m?(this.card._state.mergeComposeShapes(u,m),this.card._state.cancelComposeMerge(),this.card._state.selectComposeShape(u)):this.card._state.selectComposeShape(m),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-deselect']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.selectComposeShape(null),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-assign-room']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.assignComposeRoom(l.dataset.shapeId,l.dataset.roomId),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-save']").forEach(l=>{this.card._on(l,"click",async()=>{let m=this.card._state.mapSegmentsData()?.map_id??this.card._state.activeMapId?.()??null;if(!m)return;let u=this.card._state.composeToSegments();if(u.length){this.card._state.setMapActionStatus?.({type:"compose-save",status:"busy"}),this.card._scheduleRender();try{let _=u.map(b=>({id:b.id,primitives:b.primitives})),h=e.querySelector(".evcc-map-image"),f=h&&h.naturalWidth>0?{width:h.naturalWidth,height:h.naturalHeight}:null,v=await this.card._actions.setCustomSegments(m,_,f);if(!v?.saved){let b=v?.reason==="no_custom_backdrop"?this.t("bind_map.map_image_still_loading"):v?.reason?this.t("bind_map.save_failed_reason",{reason:v.reason}):this.t("bind_map.save_failed");this.card._state.setMapActionStatus?.({type:"compose-save",status:"error",message:b}),this.card._scheduleRender();return}for(let b of u)await this.card._actions.setSegmentRoomLink(m,b.id,b.room_id??null);await this.card._actions.getMapSegments(m),this.card._state.clearMapActionStatus?.(),this.card._scheduleRender()}catch(_){console.error("[eufy-vacuum-command-center] save custom segments failed:",_),this.card._state.setMapActionStatus?.({type:"compose-save",status:"error",message:_?.message??this.t("bind_map.save_failed")}),this.card._scheduleRender()}}})}),e.querySelectorAll("[data-action='compose-delete']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();m&&(this.card._state.deleteComposeShape(m),this.card._scheduleRender())})}),e.querySelectorAll("[data-action='compose-clear']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.clearComposeDraft(),this.card._scheduleRender()})});let r=l=>{let u=(this.card._state.getRoomsForActiveMap?.()??[]).find(_=>String(_.id??_.room_id)===String(l));return(u?.floor_fit??u?.floorFit)||{}},n=l=>this.card._state.floorFitDraft?.(l)??r(l),i=l=>{let m=this.card._state.floorRotDraft?.(l);if(m!=null)return m;let _=(this.card._state.getRoomsForActiveMap?.()??[]).find(h=>String(h.id??h.room_id)===String(l));return Number(_?.floor_rotation??_?.floorRotation??0)||0},s=l=>{clearTimeout(this._floorFitSaveTimer),this._floorFitSaveTimer=setTimeout(async()=>{let m=this.card._state.floorFitDraft?.(l);if(m!=null){this.card._state.setMapActionStatus?.({type:"floor-fit-save",status:"busy"}),this.card._scheduleRender();try{await this.card._actions.updateRoomFields?.(l,{floor_fit:m}),this.card._state.setMapActionStatus?.(null)}catch{this.card._state.setMapActionStatus?.({type:"floor-fit-save",status:"error"})}this.card._scheduleRender()}},700)};e.querySelectorAll("[data-action='floor-place-room']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.setFloorPlacementRoomId?.(l.dataset.roomId),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='floor-fit-move']").forEach(l=>{this.card._on(l,"click",()=>{let m=l.dataset.roomId;if(!m)return;let u=(this.card._state.floorFitStep?.()??3)*.02,_=n(m),[h,f]=_r(Number(l.dataset.dx)||0,Number(l.dataset.dy)||0,this.card._state.effectiveMapRotation?.()??0);this.card._state.setFloorFitDraft?.(m,{tx:(Number(_.tx)||0)+h*u,ty:(Number(_.ty)||0)+f*u},r(m)),s(m),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='floor-fit-zoom']").forEach(l=>{this.card._on(l,"click",()=>{let m=l.dataset.roomId,u=Number(l.dataset.mult);if(!m||!Number.isFinite(u)||u<=0)return;let _=n(m);this.card._state.setFloorFitDraft?.(m,{scale:(Number(_.scale)||1)*u},r(m)),s(m),this.card._scheduleRender()})});let c=l=>{clearTimeout(this._floorRotSaveTimer),this._floorRotSaveTimer=setTimeout(async()=>{let m=this.card._state.floorRotDraft?.(l);if(m!=null){this.card._state.setMapActionStatus?.({type:"floor-fit-save",status:"busy"}),this.card._scheduleRender();try{await this.card._actions.updateRoomFields?.(l,{floor_rotation:m}),this.card._state.setMapActionStatus?.(null)}catch{this.card._state.setMapActionStatus?.({type:"floor-fit-save",status:"error"})}this.card._scheduleRender()}},700)};e.querySelectorAll("[data-action='floor-fit-rotate']").forEach(l=>{this.card._on(l,"click",()=>{let m=l.dataset.roomId,u=Number(l.dataset.delta);if(!m||!Number.isFinite(u))return;let _=ht(i(m)+u);this.card._state.setFloorRotDraft?.(m,_),c(m),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='floor-fit-step']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.setFloorFitStep?.(Number(l.dataset.step??3)),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='floor-fit-reset']").forEach(l=>{this.card._on(l,"click",()=>{let m=l.dataset.roomId;m&&(this.card._state.resetFloorFitDraft?.(m),s(m),this.card._scheduleRender())})}),e.querySelectorAll("[data-action='compose-step']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.setComposeStep(Number(l.dataset.step??3)),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-move-scope']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.setComposeMoveScope(l.dataset.scope),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-move']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();if(!m)return;let u=this.card._state.composeStep?.()??3;this.card._state.moveComposeScoped(m,Number(l.dataset.dx??0)*u,Number(l.dataset.dy??0)*u),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-scale']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();m&&(this.card._state.scaleComposeShape(m,Number(l.dataset.factor??1)),this.card._scheduleRender())})}),e.querySelectorAll("[data-action='compose-resize']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();if(!m)return;let u=this.card._state.composeStep?.()??3;this.card._state.resizeComposeShape(m,l.dataset.dim,Number(l.dataset.delta??0)*u),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-rotate']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();m&&(this.card._state.rotateComposeShape(m,Number(l.dataset.deg??0)),this.card._scheduleRender())})}),e.querySelectorAll("[data-action='compose-merge-start']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();m&&(this.card._state.startComposeMerge(m),this.card._scheduleRender())})}),e.querySelectorAll("[data-action='compose-merge-cancel']").forEach(l=>{this.card._on(l,"click",()=>{this.card._state.cancelComposeMerge(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='compose-split']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();m&&(this.card._state.splitComposeShape(m),this.card._scheduleRender())})}),e.querySelectorAll("[data-action='compose-toggle-op']").forEach(l=>{this.card._on(l,"click",()=>{let m=this.card._state.composeSelectedId();m&&(this.card._state.toggleComposeOp(m),this.card._scheduleRender())})});let d=e.querySelector(".evcc-map-container--config .evcc-map-layers");d&&this.card._on(d,"click",l=>{if((this.card._state.segmentationMode?.()??"cv")!=="custom")return;if(this.card._state.composeMergeFrom?.()){this.card._state.cancelComposeMerge(),this.card._scheduleRender();return}let m=this.card._state.composeSelectedId?.();if(!m||l.target?.closest?.("[data-action='compose-select']")||l.target?.closest?.("[data-action='furnished-art-drag']"))return;if(this.card._mapDragOccurred){this.card._mapDragOccurred=!1;return}let u=d.getBoundingClientRect();if(!u.width||!u.height)return;let _=this.card._state.effectiveMapRotation?.()&&this.card._state.isLiveBackdropActive?.()?this.card._state.effectiveMapRotation():0,[h,f]=this.card._state.unrotatePct((l.clientX-u.left)/u.width*100,(l.clientY-u.top)/u.height*100,_);this.card._state.placeComposeScoped(m,h,f),this.card._scheduleRender()}),e.querySelectorAll("[data-action='nudge-segment']").forEach(l=>{this.card._on(l,"click",async()=>{let m=l.dataset.segmentId,u=Number(l.dataset.dx??0),_=Number(l.dataset.dy??0),f=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??this.card._state.activeMapId?.()??null;if(!(!m||!f))try{await this.card._actions.adjustMapSegment(f,m,{delta_x:u,delta_y:_}),await this.card._actions.getMapSegments(f),this.card._state.mapSegmentsData()&&this.card._scheduleRender()}catch(v){console.error("[eufy-vacuum-command-center] Nudge failed:",v)}})}),e.querySelectorAll("[data-action='reset-segment-adjustment']").forEach(l=>{this.card._on(l,"click",async()=>{let m=l.dataset.segmentId,_=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??this.card._state.activeMapId?.()??null;if(!m||!_)return;let h=this.card._state.mapSegments().find(y=>String(y.segment_id)===String(m));if(!h)return;let f=h.translation_offset,v=Array.isArray(f)?f[0]??0:f?.x??0,b=Array.isArray(f)?f[1]??0:f?.y??0;if(!(v===0&&b===0))try{await this.card._actions.adjustMapSegment(_,m,{delta_x:-v,delta_y:-b}),await this.card._actions.getMapSegments(_),this.card._state.mapSegmentsData()&&this.card._scheduleRender()}catch(y){console.error("[eufy-vacuum-command-center] Reset failed:",y)}})}),e.querySelectorAll("[data-action='adjust-edge']").forEach(l=>{this.card._on(l,"click",async()=>{let m=l.dataset.segmentId,u=l.dataset.edge,_=Number(l.dataset.delta??0),f=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??this.card._state.activeMapId?.()??null;if(!m||!f||!u)return;let v={[`edge_${u}`]:_};try{await this.card._actions.adjustMapSegment(f,m,v),await this.card._actions.getMapSegments(f),this.card._state.mapSegmentsData()&&this.card._scheduleRender()}catch(b){console.error("[eufy-vacuum-command-center] Edge adjust failed:",b)}})}),e.querySelectorAll("[data-action='select-vertex']").forEach(l=>{this.card._on(l,"click",m=>{m.stopPropagation();let u=Number(l.dataset.vertexIndex),_=this.card._state.configSelectedVertexIndex?.();this.card._state.setConfigSelectedVertexIndex(_===u?null:u),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='nudge-vertex']").forEach(l=>{this.card._on(l,"click",async()=>{let m=l.dataset.segmentId,u=Number(l.dataset.vertexIndex),_=Number(l.dataset.dx??0),h=Number(l.dataset.dy??0),v=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??this.card._state.activeMapId?.()??null;if(!(!m||!v))try{await this.card._actions.adjustMapSegment(v,m,{vertex_moves:[{index:u,delta_x:_,delta_y:h}]}),await this.card._actions.getMapSegments(v),this.card._state.mapSegmentsData()&&this.card._scheduleRender()}catch(b){console.error("[eufy-vacuum-command-center] Vertex nudge failed:",b)}})}),e.querySelectorAll("[data-action='reset-vertex']").forEach(l=>{this.card._on(l,"click",async()=>{let m=l.dataset.segmentId,u=Number(l.dataset.vertexIndex),h=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??this.card._state.activeMapId?.()??null;if(!m||!h)return;let v=(this.card._state.mapSegments().find(b=>String(b.segment_id)===String(m))?.vertex_adjustment??[]).find(b=>b.index===u);if(!(!v||!v.delta_x&&!v.delta_y))try{await this.card._actions.adjustMapSegment(h,m,{vertex_moves:[{index:u,delta_x:-(v.delta_x??0),delta_y:-(v.delta_y??0)}]}),await this.card._actions.getMapSegments(h),this.card._state.mapSegmentsData()&&this.card._scheduleRender()}catch(b){console.error("[eufy-vacuum-command-center] Vertex reset failed:",b)}})}),e.querySelectorAll("[data-action='assign-segment-room']").forEach(l=>{this.card._on(l,"click",()=>{let m=l.dataset.segmentId,u=l.dataset.roomId;if(!m||!u)return;let _=this.card._state,h=_.roomIdForSegment(m),f=_.mapSegmentsData()?.map_id;h!=null&&String(h)===String(u)?(_.unassignSegmentRoom(m),f&&this.card._actions?.setSegmentRoomLink?.(f,m,null)):(_.assignSegmentRoom(m,u),f&&this.card._actions?.setSegmentRoomLink?.(f,m,u)),this.card._scheduleRender()})})},a._ensureMapSegments=async function(){let t=(this.card._state.getRoomsForActiveMap?.()??[])[0]?.mapId??this.card._state.activeMapId?.()??null;if(t&&!(this.card._state.mapSegmentsData()&&this._mapSegmentsMapId===t)&&!this._mapSegmentsFetching){this.card._state.mapSegmentsData()&&this._mapSegmentsMapId!==t&&this.card._state.setMapSegmentsData?.(null),this._mapSegmentsFetching=!0;try{await this.card._actions.getMapSegments(t),this._mapSegmentsMapId=t,this.card._state.mapSegmentsData()&&(this._syncSegmentsFromRooms(),this.card._scheduleRender())}catch(r){console.error("[eufy-vacuum-command-center] Failed to load map segments:",r)}finally{this._mapSegmentsFetching=!1}}},a._bindMapAnimalSelect=function(e){e.querySelectorAll("[data-action='map-animal-select']").forEach(t=>{this.card._on(t,"change",()=>{this.card._state.setMapAnimalSelection?.(t.value),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='toggle-mascot-bar']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleMascotBarCollapsed?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='map-animal-toggle']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleMapAnimalEnabled?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='map-animal-follow-toggle']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleMapAnimalFollowsRobot?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='map-animal-moonwalk-toggle']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleMapAnimalMoonwalk?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='map-texture-toggle']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleMapFloorTextureEnabled?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='stall-capture-toggle']").forEach(t=>{this.card._on(t,"click",async()=>{let r=!this.card._state.stallCaptureEnabled?.();await this.card._actions?.setStallCapture?.(r),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='room-texture-toggle']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleRoomFloorTextureEnabled?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='map-labels-toggle']").forEach(t=>{this.card._on(t,"click",()=>{this.card._state.toggleMapRoomLabelsEnabled?.(),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='map-animal-scale']").forEach(t=>{this.card._on(t,"input",()=>{this.card._state.setMapAnimalScale?.(t.value);let r=e.querySelector(".evcc-map-animal"),n=r?.querySelector("animal-svg");if(r&&n){let i=parseFloat(t.value)||1,s=Math.round(64*i)+"px",c=Math.round(44*i)+"px";r.style.width=s,r.style.height=c,n.setAttribute("width",s),n.setAttribute("height",c)}}),this.card._on(t,"change",()=>{this.card._scheduleRender()})})},a._bindMapAnimal=function(e){e.querySelectorAll("[data-action='map-dot-click']").forEach(t=>{let r=e.querySelector(".evcc-map-layers");r&&this.card._on(t,"pointerdown",n=>{if(n.button!==0||this.card._state.zoneDrawMode?.()||this.card._state.gotoMode?.())return;n.stopPropagation(),n.preventDefault();let i=t.dataset.anchorKey;if(!i)return;t.setPointerCapture(n.pointerId),t.classList.add("evcc-map-animal--dragging");let s=r.getBoundingClientRect(),c=this.card._state.effectiveMapRotation?.()??0,d=(S,k)=>this.card._state.unrotatePct((S-s.left)/s.width*100,(k-s.top)/s.height*100,c),l=parseFloat(t.style.left)||0,m=parseFloat(t.style.top)||0,[u,_]=d(n.clientX,n.clientY),h=u-l,f=_-m,v=l,b=m,y=S=>{let[k,x]=d(S.clientX,S.clientY);v=Math.max(0,Math.min(100,k-h)),b=Math.max(0,Math.min(100,x-f)),t.style.left=`${v}%`,t.style.top=`${b}%`},w=()=>{t.removeEventListener("pointermove",y),t.removeEventListener("pointerup",w),t.removeEventListener("pointercancel",w),t.classList.remove("evcc-map-animal--dragging"),this.card._state.setRoomDotAnchor?.(i,v,b);let S=this.card._state.mapSegmentsData()?.map_id;S&&i!=null&&this.card._actions?.setCompanionAnchor?.(S,i,v,b),this.card._scheduleRender()};t.addEventListener("pointermove",y),t.addEventListener("pointerup",w),t.addEventListener("pointercancel",w)})})},a._bindAreaLabelDrag=function(e){e.querySelectorAll("[data-action='area-label-drag']").forEach(t=>{let r=e.querySelector(".evcc-map-layers");r&&this.card._on(t,"pointerdown",n=>{if(n.button!==0||this.card._state.zoneDrawMode?.()||this.card._state.hideDrawMode?.()||this.card._state.gotoMode?.())return;n.stopPropagation(),n.preventDefault();let i=t.dataset.room;if(i==null||i==="")return;let s=parseFloat(t.dataset.cx),c=parseFloat(t.dataset.cy);t.setPointerCapture(n.pointerId),t.classList.add("evcc-map-ov-area--dragging");let d=r.getBoundingClientRect(),l=this.card._state.effectiveMapRotation?.()??0,m=(M,F)=>this.card._state.unrotatePct((M-d.left)/d.width*100,(F-d.top)/d.height*100,l),u=parseFloat(t.style.left)||0,_=parseFloat(t.style.top)||0,[h,f]=m(n.clientX,n.clientY),v=h-u,b=f-_,y=u,w=_,S=!1,k=M=>{let[F,N]=m(M.clientX,M.clientY);y=Math.max(0,Math.min(100,F-v)),w=Math.max(0,Math.min(100,N-b)),S=!0,t.style.left=`${y}%`,t.style.top=`${w}%`},x=()=>{if(t.removeEventListener("pointermove",k),t.removeEventListener("pointerup",x),t.removeEventListener("pointercancel",x),t.classList.remove("evcc-map-ov-area--dragging"),!S)return;Number.isFinite(s)&&Number.isFinite(c)&&Math.abs(y-s)<3&&Math.abs(w-c)<3?this.card._state.clearAreaLabelAnchor?.(i):this.card._state.setAreaLabelAnchorLocal?.(i,y,w),this.card._scheduleRender()};t.addEventListener("pointermove",k),t.addEventListener("pointerup",x),t.addEventListener("pointercancel",x)})})},a._bindRoomNameDrag=function(e){e.querySelectorAll("[data-action='room-name-drag']").forEach(t=>{let r=e.querySelector(".evcc-map-layers");r&&this.card._on(t,"pointerdown",n=>{if(n.button!==0||this.card._state.zoneDrawMode?.()||this.card._state.hideDrawMode?.()||this.card._state.gotoMode?.())return;n.stopPropagation(),n.preventDefault();let i=t.dataset.room;if(i==null||i==="")return;t.setPointerCapture(n.pointerId);let s=r.getBoundingClientRect(),c=this.card._state.effectiveMapRotation?.()??0,d=(G,O)=>this.card._state.unrotatePct((G-s.left)/s.width*100,(O-s.top)/s.height*100,c),l=parseFloat(t.style.left)||0,m=parseFloat(t.style.top)||0,[u,_]=d(n.clientX,n.clientY),h=u-l,f=_-m,v=n.clientX,b=n.clientY,y=parseFloat(t.dataset.cx),w=parseFloat(t.dataset.cy),S=l,k=m,x=!1,M=G=>{if(!x&&Math.abs(G.clientX-v)<3&&Math.abs(G.clientY-b)<3)return;let[O,X]=d(G.clientX,G.clientY);S=Math.max(0,Math.min(100,O-h)),k=Math.max(0,Math.min(100,X-f)),x=!0,t.classList.add("evcc-map-label--dragging"),t.style.left=`${S}%`,t.style.top=`${k}%`},F=()=>{t.removeEventListener("pointermove",M),t.removeEventListener("pointerup",N),t.removeEventListener("pointercancel",I),t.classList.remove("evcc-map-label--dragging")},N=()=>{F(),x?(Number.isFinite(y)&&Number.isFinite(w)&&Math.abs(S-y)<3&&Math.abs(k-w)<3?this.card._state.clearRoomNameAnchor?.(i):this.card._state.setRoomNameAnchorLocal?.(i,S,k),this.card._scheduleRender()):t.dataset.segment!=null&&t.dataset.segment!==""?this._selectSegmentFromLabelTap(t.dataset.segment):this._selectDeviceRoomFromLabelTap(i)},I=()=>{F(),x&&this.card._scheduleRender()};t.addEventListener("pointermove",M),t.addEventListener("pointerup",N),t.addEventListener("pointercancel",I)})})},a._selectSegmentFromLabelTap=function(e){if(e==null||e==="")return;let t=this.card._state,r=t.isSegmentSelected?.(e);t.toggleSegmentSelected?.(e);let n=t.getRoomsForActiveMap?.()??[],i=t.roomIdForSegment?.(e),s=i!=null?n.find(c=>String(c.id)===String(i)):null;s&&this.card._actions?.toggleRoomEnabled?this.card._actions.toggleRoomEnabled(s.mapId,s.id,r).then(()=>this.card._scheduleRender()).catch(c=>console.error("[eufy-vacuum-command-center] Room sync failed:",c)):this.card._scheduleRender()},a._selectDeviceRoomFromLabelTap=function(e){if(e==null||e==="")return;let t=this.card._state,r=t.activeMapId?.(),n=(t.getRoomsForActiveMap?.()??[]).find(i=>Number(i.id)===Number(e));this.card._actions?.toggleRoomEnabled?.(r,Number(e),n?.enabled??!1),this.card._scheduleRender?.()},a._bindFurnishedArt=function(e){let t=()=>this.card._state.mapSegmentsData()?.map_id??this.card._state.activeMapId?.()??null;e.querySelectorAll("[data-action='furnished-render-mode']").forEach(r=>{this.card._on(r,"click",async()=>{let n=t(),i=r.dataset.mode;if(!(!n||!i)){this.card._scheduleRender();try{await this.card._actions.setFurnishedRenderMode(n,i)}catch(s){console.error("[eufy-vacuum-command-center] set furnished render mode failed:",s),this.card._state.clearFurnishedRenderModeOptimistic?.(),this.card._scheduleRender();return}try{await this.card._actions.getMapSegments(n)}catch(s){console.error("[eufy-vacuum-command-center] segments refresh after render-mode set failed (mode was saved):",s)}this.card._scheduleRender()}})}),e.querySelectorAll("[data-action='upload-furnished-art']").forEach(r=>{this.card._on(r,"click",()=>{let n=document.createElement("input");n.type="file",n.accept="image/png,image/jpeg,image/webp,image/bmp";let i=async()=>{n.removeEventListener("change",i);let s=n.files?.[0];if(!s)return;let c=t(),d=this.card._state.activeCustomLayoutId?.();if(!c||!d){this.card._state.setMapActionStatus({type:"upload",variant:"furnished-art",status:"error",message:this.t("bind_map.no_active_live_map_layout")}),this.card._scheduleRender();return}this.card._state.setMapActionStatus({type:"upload",variant:"furnished-art",status:"busy"}),this.card._scheduleRender();try{let l=await Nn(s,{maxDim:2048,allowDownscale:!0});if(!l)throw new Error(this.t("bind_map.could_not_prepare_image"));if(await this.card._actions.uploadMapImage(c,l.base64,{variant:"custom",layout_id:d,art_scope:"home"}),(this.card._state.furnishedRenderMode?.()??"live")==="live")try{await this.card._actions.setFurnishedRenderMode(c,"blend")}catch{}await this.card._actions.getMapSegments(c),this.card._state.clearMapActionStatus(),this.card._scheduleRender()}catch(l){console.error("[eufy-vacuum-command-center] furnished art upload failed:",l),this.card._state.setMapActionStatus({type:"upload",variant:"furnished-art",status:"error",message:Fn(l,this.tRaw.bind(this))}),this.card._scheduleRender()}};n.addEventListener("change",i),n.click()})}),e.querySelectorAll("[data-action='furnished-export-map']").forEach(r=>{this.card._on(r,"click",async()=>{this.card._state.clearMapActionStatus?.();try{let i=`${(this.card._state.vacuumEntityId?.()??"vacuum").replace(/^.*\./,"")}_${t()??"map"}_map`,s=e.querySelector(".evcc-map-container--config img.evcc-map-image")?.getAttribute("src")||null;if(!s)throw new Error("no map image to export");let c=await fetch(s,{credentials:"same-origin"});if(!c.ok)throw new Error(`fetch ${c.status}`);let d=await c.blob();if(!d||!d.size)throw new Error("empty image");let l={"image/jpeg":"jpg","image/jpg":"jpg","image/webp":"webp","image/png":"png","image/bmp":"bmp"}[d.type],m=(s.split("?")[0].match(/\.(png|jpe?g|webp|bmp)$/i)?.[1]||"").toLowerCase().replace("jpeg","jpg"),u=l||m||"png",_=URL.createObjectURL(d),h=document.createElement("a");h.href=_,h.download=`${i}.${u}`,document.body.appendChild(h),h.click(),h.remove(),setTimeout(()=>URL.revokeObjectURL(_),1e3),this.card._scheduleRender()}catch(n){console.error("[eufy-vacuum-command-center] export map image failed:",n),this.card._state.setMapActionStatus?.({type:"export",variant:"furnished-map",status:"error",message:this.t("bind_map.could_not_save_map_image")}),this.card._scheduleRender()}})}),e.querySelectorAll("[data-action='furnished-art-nudge']").forEach(r=>{this.card._on(r,"click",()=>{this.card._state.nudgeFurnishedArt?.(Number(r.dataset.dx??0),Number(r.dataset.dy??0)),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='furnished-art-scale']").forEach(r=>{this.card._on(r,"click",()=>{this.card._state.scaleFurnishedArt?.(Number(r.dataset.factor??1)),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='furnished-art-rotate']").forEach(r=>{this.card._on(r,"click",()=>{this.card._state.rotateFurnishedArt?.(Number(r.dataset.deg??0)),this.card._scheduleRender()})}),e.querySelectorAll("[data-action='furnished-art-rotate-slider']").forEach(r=>{let n=null,i=()=>e.querySelector(".evcc-map-art--editable"),s=()=>e.querySelector(".evcc-map-furnished-rotate-readout"),c=l=>{let m=i();if(m){let _=this.card._state.furnishedArtTransform?.()??{tx:0,ty:0,scale:1},h=Number(_.tx)||0,f=Number(_.ty)||0,v=Number(_.scale)||1;m.style.transform=`translate(${h.toFixed(3)}%, ${f.toFixed(3)}%) rotate(${l}deg) scale(${v})`}let u=s();u&&(u.textContent=`${((l%360+360)%360).toFixed(1)}\xB0`)};this.card._on(r,"pointerdown",()=>{this.card._furnishedGestureActive=!0,n=Number(this.card._state.furnishedArtTransform?.()?.rotation??0)}),this.card._on(r,"input",()=>{n==null&&(n=Number(this.card._state.furnishedArtTransform?.()?.rotation??0));let l=n+(Number(r.value)||0);this.card._state.setFurnishedArtRotationAbsolute?.(l),c(l)});let d=()=>{n=null,r.value=0,this.card._furnishedGestureActive=!1,this.card._scheduleRender()};this.card._on(r,"change",d),this.card._on(r,"pointerup",d),this.card._on(r,"pointercancel",d)}),e.querySelectorAll("[data-action='furnished-art-save']").forEach(r=>{this.card._on(r,"click",async()=>{let n=t();if(!n)return;let i=this.card._state.furnishedArtTransform?.();try{await this.card._actions.setFurnishedArtPlacement(n,i),await this.card._actions.getMapSegments(n),this.card._state.clearFurnishedArtDraft?.(),this.card._scheduleRender()}catch(s){console.error("[eufy-vacuum-command-center] save furnished art placement failed:",s)}})}),e.querySelectorAll("[data-action='furnished-art-clear']").forEach(r=>{this.card._on(r,"click",async()=>{let n=t();if(n)try{await this.card._actions.setFurnishedArtPlacement(n,null),this.card._state.clearFurnishedArtDraft?.(),await this.card._actions.getMapSegments(n),this.card._scheduleRender()}catch(i){console.error("[eufy-vacuum-command-center] clear furnished art placement failed:",i)}})}),e.querySelectorAll("[data-action='furnished-art-drag']").forEach(r=>{let n=r.closest(".evcc-map-layers")??e.querySelector(".evcc-map-container--config .evcc-map-layers");n&&this.card._on(r,"pointerdown",i=>{if(i.button!==0)return;i.stopPropagation(),i.preventDefault(),r.setPointerCapture(i.pointerId),r.classList.add("evcc-map-art--dragging"),this.card._furnishedGestureActive=!0;let s=n.getBoundingClientRect(),c=this.card._state.effectiveMapRotation?.()??0,d=(k,x)=>this.card._state.unrotatePct((k-s.left)/s.width*100,(x-s.top)/s.height*100,c),l=this.card._state.furnishedArtTransform?.()??{tx:0,ty:0,scale:1,rotation:0},m=Number(l.tx)||0,u=Number(l.ty)||0,[_,h]=d(i.clientX,i.clientY),f=m,v=u,b=!1,y=()=>{let k=Number(this.card._state.furnishedArtTransform?.()?.scale??l.scale??1)||1,x=Number(this.card._state.furnishedArtTransform?.()?.rotation??l.rotation??0);r.style.transform=`translate(${f.toFixed(3)}%, ${v.toFixed(3)}%) rotate(${x}deg) scale(${k})`},w=k=>{let[x,M]=d(k.clientX,k.clientY);f=m+(x-_),v=u+(M-h),b=!0,y()},S=()=>{r.removeEventListener("pointermove",w),r.removeEventListener("pointerup",S),r.removeEventListener("pointercancel",S),r.classList.remove("evcc-map-art--dragging"),this.card._furnishedGestureActive=!1,b&&this.card._state.setFurnishedArtOffset?.(f,v),this.card._scheduleRender()};r.addEventListener("pointermove",w),r.addEventListener("pointerup",S),r.addEventListener("pointercancel",S)})})},a._handleRoomTap=function(e,t,r){let n=this.card._state;if(n.gotoMode?.()){this._handleGotoTap(e,t,r);return}if(n.zoneDrawMode?.()||n.hideDrawMode?.()||n.isMapAnchorMode?.()||!(n.overlaysAligned?.()??!1))return;let i=e.querySelector(".evcc-map-layers");if(!i)return;let s=i.getBoundingClientRect();if(!s.width||!s.height)return;let c=(t-s.left)/s.width*100,d=(r-s.top)/s.height*100,l=n.effectiveMapRotation?.()??0,[m,u]=n.unrotatePct(c,d,l),_=n.mapRenderData?.(),h=_&&_.present?n.roomIdAtContentPct(m,u,_):n.deviceRoomIdAtContentPct?.(m,u);if(h==null)return;let f=n.activeMapId?.(),v=(n.getRoomsForActiveMap?.()??[]).find(b=>Number(b.id)===Number(h));this.card._actions?.toggleRoomEnabled?.(f,h,v?.enabled??!1),this.card._scheduleRender?.()},a._handleGotoTap=function(e,t,r){let n=this.card._state;if(!(n.overlaysAligned?.()??!1))return;let i=e.querySelector(".evcc-map-layers");if(!i)return;let s=i.getBoundingClientRect();if(!s.width||!s.height)return;let c=(t-s.left)/s.width*100,d=(r-s.top)/s.height*100,l=n.gotoPointToNormalized?.(c,d,this._liveMapDims(e));l&&(this.card._actions?.sendGoto?.(l),n.setGotoMode?.(!1),this.card._scheduleRender?.())},a._bindMapSwitch=function(){this.card._onAll("[data-action='map-switch-select']","change",async e=>{e.stopPropagation();let t=this.card._state.mapSwitcher?.()?.entity_id;if(!t)return;let r=e.currentTarget.value;this.card._state.setMapSwitchPending?.(r),this.card._scheduleRender?.(),await this.card._actions.switchMap?.(t,r),await this.card.refreshDashboardSnapshot?.()})},a._bindMapZoomPan=function(e){let t=e.querySelector(".evcc-map-container");if(!t)return;let r=()=>{let u=t.querySelector(".evcc-map-layers");if(!u)return;this.card._state.clampMapTransform?.(t.clientWidth,t.clientHeight)&&this.card._state._persistMapTransform?.();let _=this.card._state.mapZoom?.()??1,h=this.card._state.mapTranslateX?.()??0,f=this.card._state.mapTranslateY?.()??0;u.style.transform=`translate(${h}px,${f}px) scale(${_})`},n=u=>{let _=this.card._state.mapZoom?.()??1,h=t.getBoundingClientRect(),f=h.width/2,v=h.height/2;this.card._state.applyMapZoom?.(_*u,f,v),r(),this.card._scheduleRender?.()};e.querySelectorAll("[data-action='map-zoom-in']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation(),n(1.25)})}),e.querySelectorAll("[data-action='map-zoom-out']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation(),n(.8)})}),e.querySelectorAll("[data-action='map-zoom-fit']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation(),this.card._state.resetMapTransform?.(),r(),this.card._scheduleRender?.()})}),e.querySelectorAll("[data-action='map-rotate']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation(),this.card._state.setZoneDrawMode?.(!1),this.card._state.setHideDrawMode?.(!1);let h=this.card._state.mapSegmentsData?.()?.map_id??this.card._state.activeMapId?.()??null;this.card._actions.rotateLiveMap?.(h),this.card._scheduleRender?.()})}),e.querySelectorAll("[data-action='map-frame-ack']").forEach(u=>{this.card._on(u,"click",async _=>{_.stopPropagation(),await this.card._actions.acknowledgeMapFrame?.(),await this.card.refreshDashboardSnapshot?.()})}),e.querySelectorAll("[data-action='toggle-zone-draw']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation();let h=!this.card._state.zoneDrawMode?.();h&&this.card._state.setGotoMode?.(!1),this.card._state.setZoneDrawMode?.(h),this.card._scheduleRender?.()})}),e.querySelectorAll("[data-action='toggle-goto']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation();let h=!this.card._state.gotoMode?.();h&&(this.card._state.setZoneDrawMode?.(!1),this.card._state.setHideDrawMode?.(!1)),this.card._state.setGotoMode?.(h),this.card._scheduleRender?.()})}),e.querySelectorAll("[data-action='zone-clean-cancel']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation(),this.card._state.setZoneDrawMode?.(!1),this.card._scheduleRender?.()})}),e.querySelectorAll("[data-action='zone-clear']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation(),this.card._state.clearZoneDrafts?.(),this.card._scheduleRender?.()})}),e.querySelectorAll("[data-action='zone-setting']").forEach(u=>{this.card._on(u,"change",_=>{_.stopPropagation(),this.card._actions.setVacuumSetting?.(u.dataset.entityId,u.value)})}),e.querySelectorAll("[data-action='zone-native-setting']").forEach(u=>{this.card._on(u,"change",_=>{_.stopPropagation(),this.card._state.setZoneSetting?.(u.dataset.settingKey,u.value)})}),this.card._onAll?.("[data-action='zone-fanspeed']","change",u=>{u.stopPropagation(),this.card._actions.setVacuumFanSpeed?.(u.target.value)}),e.querySelectorAll("[data-action='zone-remove']").forEach(u=>{this.card._on(u,"click",_=>{_.stopPropagation();let h=Number(u.dataset.zoneIndex);Number.isNaN(h)||this.card._state.removeZoneDraft?.(h),this.card._scheduleRender?.()})}),e.querySelectorAll("[data-action='zone-clean-confirm']").forEach(u=>{this.card._on(u,"click",async _=>{if(_.stopPropagation(),!this.card._state.canDrawZone?.()){this.card._state.setZoneDrawMode?.(!1),this.card._scheduleRender?.();return}let h=this._liveMapDims(e),f=this.card._state.zoneDraftsToNormalizedRects?.(h)??[];if(!f.length){console.warn("[eufy-vacuum-command-center] zone clean: nothing drawn or live image not ready");return}try{let v=this.card._state.zoneSettingsPayload?.()??null;await this.card._actions.cleanZone?.(f,1,v)}catch(v){console.error("[eufy-vacuum-command-center] zone clean failed:",v)}this.card._state.setZoneDrawMode?.(!1),this.card._scheduleRender?.()})}),this.card._on(t,"wheel",u=>{if(!u.ctrlKey)return;u.preventDefault();let _=t.getBoundingClientRect(),h=u.clientX-_.left,f=u.clientY-_.top,v=u.deltaY<0?1.1:1/1.1,b=this.card._state.mapZoom?.()??1;this.card._state.applyMapZoom?.(b*v,h,f),r(),this.card._scheduleRender?.()},{passive:!1});let i=!1,s=0,c=0,d=!1;this.card._on(t,"pointerdown",u=>{if(u.button!==0)return;if(this.card._state.zoneDrawMode?.()&&this.card._state.canDrawZone?.()){let b=t.querySelector(".evcc-map-layers");if(!b)return;let y=b.getBoundingClientRect();if(!y.width||!y.height)return;u.preventDefault();let w=I=>Math.min(Math.max(I,0),100),S=w((u.clientX-y.left)/y.width*100),k=w((u.clientY-y.top)/y.height*100),x={x:S,y:k,w:0,h:0},M=()=>{let I=t.querySelector(".evcc-zone-draft");I&&(I.style.left=Math.min(x.x,x.x+x.w)+"%",I.style.top=Math.min(x.y,x.y+x.h)+"%",I.style.width=Math.abs(x.w)+"%",I.style.height=Math.abs(x.h)+"%",I.style.display="block")};M();let F=I=>{x={x:S,y:k,w:w((I.clientX-y.left)/y.width*100)-S,h:w((I.clientY-y.top)/y.height*100)-k},M()},N=()=>{document.removeEventListener("pointermove",F),document.removeEventListener("pointerup",N),document.removeEventListener("pointercancel",N),!(Math.abs(x.w)<1||Math.abs(x.h)<1)&&(this.card._state.addZoneDraft?.(x),this.card._scheduleRender?.())};document.addEventListener("pointermove",F),document.addEventListener("pointerup",N),document.addEventListener("pointercancel",N);return}if(this.card._state.hideDrawMode?.()&&this.card._state.canDrawHideArea?.()){if(u.target.closest("[data-action='delete-hidden-region']"))return;let b=t.querySelector(".evcc-map-layers");if(!b)return;let y=b.getBoundingClientRect();if(!y.width||!y.height)return;u.preventDefault();let w=I=>Math.min(Math.max(I,0),100),S=w((u.clientX-y.left)/y.width*100),k=w((u.clientY-y.top)/y.height*100),x={x:S,y:k,w:0,h:0},M=()=>{let I=t.querySelector(".evcc-hide-draft");I&&(I.style.left=Math.min(x.x,x.x+x.w)+"%",I.style.top=Math.min(x.y,x.y+x.h)+"%",I.style.width=Math.abs(x.w)+"%",I.style.height=Math.abs(x.h)+"%",I.style.display="block")};M();let F=I=>{x={x:S,y:k,w:w((I.clientX-y.left)/y.width*100)-S,h:w((I.clientY-y.top)/y.height*100)-k},M()},N=()=>{if(document.removeEventListener("pointermove",F),document.removeEventListener("pointerup",N),document.removeEventListener("pointercancel",N),Math.abs(x.w)<1||Math.abs(x.h)<1)return;let I=this.card._state.mapImageSize?.(),G=Array.isArray(I)&&I.length===2?{width:I[0],height:I[1]}:null,O=this.card._state._rectToNormalized?.(x,G);if(!O)return;let X=[...this.card._state.hiddenRegions?.()??[],O];this.card._actions?.setHiddenRegions?.(X),this.card._scheduleRender?.()};document.addEventListener("pointermove",F),document.addEventListener("pointerup",N),document.addEventListener("pointercancel",N);return}if(this.card._mapDragOccurred=!1,u.target.closest("[data-action='map-dot-click']")||u.target.closest("[data-action='area-label-drag']"))return;i=!0,d=!1,s=u.clientX,c=u.clientY;let _=u.clientX,h=u.clientY,f=b=>{if(!i)return;let y=b.clientX-s,w=b.clientY-c;s=b.clientX,c=b.clientY,!(!d&&Math.abs(y)<3&&Math.abs(w)<3)&&(d=!0,this.card._mapDragOccurred=!0,this.card._state.applyMapPan?.(y,w),r())},v=()=>{i=!1,document.removeEventListener("pointermove",f),document.removeEventListener("pointerup",v),document.removeEventListener("pointercancel",v),d||this._handleRoomTap(t,_,h)};document.addEventListener("pointermove",f),document.addEventListener("pointerup",v),document.addEventListener("pointercancel",v)}),this.card._on(t,"dblclick",u=>{u.target.closest("[data-action='toggle-segment']")||(this.card._state.resetMapTransform?.(),r())});let l={},m=null;this.card._on(t,"touchstart",u=>{Array.from(u.changedTouches).forEach(_=>{l[_.identifier]={x:_.clientX,y:_.clientY}}),Object.keys(l).length===2&&(u.preventDefault(),m=On(l))},{passive:!1}),this.card._on(t,"touchmove",u=>{Array.from(u.changedTouches).forEach(y=>{l[y.identifier]={x:y.clientX,y:y.clientY}});let _=Object.values(l);if(_.length!==2||m===null)return;u.preventDefault();let h=On(l),f=t.getBoundingClientRect(),v=(_[0].x+_[1].x)/2-f.left,b=(_[0].y+_[1].y)/2-f.top;this.card._state.applyMapZoom?.((this.card._state.mapZoom?.()??1)*(h/m),v,b),r(),m=h},{passive:!1}),this.card._on(t,"touchend",u=>{Array.from(u.changedTouches).forEach(_=>{delete l[_.identifier]}),Object.keys(l).length<2&&(m=null)}),r(),this._observeMapResize(t,r)},a._observeMapResize=function(e,t){this._mapResizeApply=t,!(typeof ResizeObserver>"u")&&(this._mapResizeObserver&&this._mapResizeTarget===e||(this._mapResizeObserver&&this._mapResizeObserver.disconnect(),this._mapResizeTarget=e,this._mapResizeObserver=new ResizeObserver(()=>this._mapResizeApply?.()),this._mapResizeObserver.observe(e)))},a._teardownMapResize=function(){this._mapResizeObserver&&(this._mapResizeObserver.disconnect(),this._mapResizeObserver=null),this._mapResizeTarget=null,this._mapResizeApply=null}}function On(a){let[o,e]=Object.values(a);return Math.sqrt((o.x-e.x)**2+(o.y-e.y)**2)}var hc=34e5;function Dn(a){let o=a.length;if(!o)return 0;let e=0;return a.charCodeAt(o-1)===61&&e++,o>1&&a.charCodeAt(o-2)===61&&e++,Math.floor(o*3/4)-e}function $n(a){return new Promise((o,e)=>{let t=new FileReader;t.onerror=()=>e(t.error||new Error("FileReader failed")),t.onload=()=>{let r=String(t.result||""),n=r.indexOf(",");o(n>=0?r.slice(n+1):r)},t.readAsDataURL(a)})}async function fc(a){if(typeof createImageBitmap=="function")try{let e=await createImageBitmap(a,{imageOrientation:"from-image"});return{source:e,width:e.width,height:e.height,close:()=>e.close?.()}}catch{}let o=URL.createObjectURL(a);try{let e=await new Promise((t,r)=>{let n=new Image;n.onload=()=>t(n),n.onerror=()=>r(new Error("Could not decode image file")),n.src=o});return{source:e,width:e.naturalWidth,height:e.naturalHeight,close:()=>URL.revokeObjectURL(o)}}catch(e){throw URL.revokeObjectURL(o),e}}var vt=null;async function gc(){if(vt!=null)return vt;try{let a=document.createElement("canvas");a.width=a.height=2;let o=a.getContext("2d",{alpha:!0});o.clearRect(0,0,2,2),o.fillStyle="rgba(255,0,0,1)",o.fillRect(1,1,1,1);let e=await new Promise(i=>a.toBlob(i,"image/webp",.8));if(!e||e.type!=="image/webp"||typeof createImageBitmap!="function")return vt=!1,!1;let t=await createImageBitmap(e),r=document.createElement("canvas");r.width=r.height=2;let n=r.getContext("2d",{alpha:!0});n.clearRect(0,0,2,2),n.drawImage(t,0,0),t.close?.(),vt=n.getImageData(0,0,1,1).data[3]===0}catch{vt=!1}return vt}function vc(a,o,e,t,r){let n=document.createElement("canvas");n.width=o,n.height=e;let i=n.getContext("2d",{alpha:!0});return i?(i.imageSmoothingEnabled=!0,i.imageSmoothingQuality="high",i.drawImage(a,0,0,o,e),new Promise((s,c)=>n.toBlob(d=>d?s(d):c(new Error("canvas.toBlob returned null (encode failed)")),t,r))):Promise.reject(new Error("Could not get a 2D canvas context"))}async function Nn(a,{maxDim:o=2048,ceilingBytes:e=hc,allowDownscale:t=!0}={}){if(Math.ceil(a.size/3)*4<=e){let n=await $n(a),i=Dn(n);if(i<=e)return{base64:n,width:null,height:null,mime:a.type||null,bytes:i}}if(!t)throw new Error("Image too large for upload. Crop or shrink this map screenshot to a smaller file, then try again.");let r=await fc(a);try{let{source:n,width:i,height:s}=r;if(!i||!s)throw new Error("Decoded image has zero size (corrupt or unsupported file)");let c=await gc()?"image/webp":"image/png",d=Math.max(1,Math.floor(o)),l=.85,m=null,u=!1;for(let _=0;_<7;_++){let h=Math.min(1,d/Math.max(i,s)),f=Math.max(1,Math.round(i*h)),v=Math.max(1,Math.round(s*h)),b=await vc(n,f,v,c,c==="image/webp"?l:void 0),y=await $n(b),w=Dn(y),S={base64:y,width:f,height:v,mime:c,bytes:w};if((!m||w<m.bytes)&&(m=S),h<1&&!u&&(console.warn(`[eufy-vacuum-command-center] backdrop downscaled to ${f}\xD7${v} to fit the upload limit`),u=!0),w<=e)return S;let k=Math.max(256,Math.floor(d*.8));if(c==="image/webp"&&l>.5&&(l=+(l-.1).toFixed(2)),k===d&&(c!=="image/webp"||l<=.5))break;d=k}return m}finally{r.close?.()}}function Fn(a,o){return a===3||a&&typeof a.message=="string"&&/connection lost/i.test(a.message)?o("bind_map.image_too_large"):a&&a.message?a.message:o("bind_map.upload_failed_generic")}var na=class{constructor(o,e,t){this.hass=o,this.state=e,this.card=t??null}sync(o,e){return this.hass=o,this.state=e,this}t(o,e){return this.card?._renderers?.t?.(o,e)??o}esc(o){return this.card?._renderers?.escapeHtml?.(o)??String(o??"")}showToast(o,e){return this.card?.showToast?.(o,e)}};var bc={job_in_progress:"service_reasons.job_in_progress",job_paused:"service_reasons.job_paused",onboarding_required:"service_reasons.onboarding_required",all_selected_rooms_blocked:"service_reasons.all_selected_rooms_blocked",vacuum_missing:"service_reasons.vacuum_missing",map_mismatch:"service_reasons.map_mismatch",no_active_custom_layout:"service_reasons.no_active_custom_layout",unreadable_image_dimensions:"service_reasons.unreadable_image_dimensions",theme_not_found:"service_reasons.theme_not_found",empty_draft:"service_reasons.empty_draft",invalid_payload:"service_reasons.invalid_payload",missing_theme:"service_reasons.missing_theme",missing_name:"service_reasons.missing_name",invalid_tokens:"service_reasons.invalid_tokens",invalid_colors:"service_reasons.invalid_colors",invalid_alpha:"service_reasons.invalid_alpha",missing_vacuum:"service_reasons.missing_vacuum",empty_scope:"service_reasons.empty_scope",no_active_theme:"service_reasons.no_active_theme"};function zn(a){a.callService=async function(o,e,t={},r=!1){if(!this.hass?.callService)return console.warn("[eufy-vacuum-command-center] callService called before hass was ready.",{domain:o,service:e,data:t}),null;try{let n=await this.hass.callService(o,e,t,void 0,!1,r),i=r?n?.response??n:void 0;return r&&i&&typeof i=="object"&&(i.success===!1||i.started===!1&&i.reason!=="confirmation_required")&&this.showServiceRefusalToast(i.reason),i}catch(n){console.error(`[eufy-vacuum-command-center] ${o}.${e} failed`,{data:t,err:n});try{let i=`${o}.${e}`,s=/\bfailed:\s*([a-z][a-z0-9_]*)\b[\s.]*$/i.exec(String(n?.message??""))?.[1];s?this.showServiceRefusalToast(s):this.showToast(this.t("common.service_failed",{service:i}),{kind:"error",ttl:6e3})}catch(i){console.error("[eufy-vacuum-command-center] toast failed",i)}return null}},a.showServiceRefusalToast=function(o){let e=String(o??""),t=bc[e],r=t?this.t(t):this.t("service_reasons.unknown",{reason:this.esc(e)});try{this.showToast(this.t("common.service_refused",{reason:r}),{kind:"error",ttl:6e3})}catch(n){console.error("[eufy-vacuum-command-center] toast failed",n)}},a.callHA=async function(o,e){return this.callService("homeassistant",o,{entity_id:e})},a.callNamedService=async function(o,e={},t=!1){let r=String(o??"").trim();if(!r||!r.includes("."))return console.warn("[eufy-vacuum-command-center] Invalid full service name",{fullService:o,data:e}),null;let[n,...i]=r.split("."),s=i.join(".");return!n||!s?(console.warn("[eufy-vacuum-command-center] Invalid split service name",{fullService:o,data:e}),null):this.callService(n,s,e,t)}}function Bn(a){a.cleanZone=async function(o,e=1,t=null){let r=this.state.vacuumEntityId();if(!r||!Array.isArray(o)||o.length===0)return null;let n={vacuum_entity_id:r,zones:o,clean_times:e};t&&Object.keys(t).length&&(n.settings=t);let i=this.state.activeMapId?.();return i&&(n.map_id=i),this.state.resetLiveTrail?.(),await this.callService($,Mr,n,!0)},a.sendGoto=async function(o){let e=this.state.vacuumEntityId();if(!e||!Array.isArray(o)||o.length!==2)return null;let t={vacuum_entity_id:e,point:o},r=this.state.activeMapId?.();return r&&(t.map_id=r),this.state.resetLiveTrail?.(),await this.callService($,Cr,t,!0)},a.setVacuumSetting=async function(o,e){return!o||e==null?null:await this.callService("select","select_option",{entity_id:o,option:e})},a.switchMap=async function(o,e){return!o||e==null?null:await this.callService("select","select_option",{entity_id:o,option:e})},a.acknowledgeMapFrame=async function(){let o=this.state.vacuumEntityId();return o?await this.callService($,Kr,{vacuum_entity_id:o},!0):null},a.setVacuumFanSpeed=async function(o){let e=this.state.vacuumEntityId();return!e||o==null||o===""?null:await this.callService("vacuum","set_fan_speed",{entity_id:e,fan_speed:o})},a.getMapSegments=async function(o){let e=this.state.vacuumEntityId();if(!e||!o)return;let t=await this.callService($,$r,{vacuum_entity_id:e,map_id:o},!0),r=t?.response??t??null;if(r!=null){this.state.setMapSegmentsData(r),this.state.maybeLoadComposeDraft?.(r);try{await this._migrateLegacyMapOverlays(o,r)}catch(n){console.warn("[evcc] map overlay migration failed",n)}}},a._migrateLegacyMapOverlays=async function(o,e){let t=this.state,r=t.getLegacySegmentRoomLinks?.();if(r&&Object.keys(r).length>0){let i=new Set;for(let c of e?.segments||[])c&&c.room_id!=null&&i.add(String(c.segment_id));let s=0;for(let[c,d]of Object.entries(r))i.has(String(c))||(await this.setSegmentRoomLink(o,c,d),s+=1);t.clearLegacySegmentRoomLinks?.(),s>0&&console?.info&&console.info(`[evcc] Migrated ${s} segment-room link(s) from localStorage to backend.`)}let n=t.getLegacyDotAnchors?.();if(n&&Object.keys(n).length>0){let i=e?.companion_anchors||{},s=0;for(let[c,d]of Object.entries(n)){if(i[c])continue;let l=d?.pct_x,m=d?.pct_y;l==null||m==null||(await this.setCompanionAnchor(o,c,l,m),s+=1)}t.clearLegacyDotAnchors?.(),s>0&&console?.info&&console.info(`[evcc] Migrated ${s} companion anchor(s) from localStorage to backend.`)}},a.analyzeMapImage=async function(o,e={}){let t=this.state.vacuumEntityId();!t||!o||await this.hass.callService($,Dr,{vacuum_entity_id:t,map_id:o,...e},void 0,!0,!0)},a.uploadMapImage=async function(o,e,t={}){let r=this.state.vacuumEntityId();!r||!o||await this.hass.callService($,Lr,{vacuum_entity_id:r,map_id:o,image_base64:e,...t},void 0,!0,!0)},a.deleteMapImage=async function(o,e="default"){let t=this.state.vacuumEntityId();if(!t||!o)return null;try{let r=await this.hass.callService($,Or,{vacuum_entity_id:t,map_id:o,variant:e},void 0,!0,!0);return r?.response??r??null}catch(r){return console.error("[eufy-vacuum-command-center] deleteMapImage failed",r),null}},a.adjustMapSegment=async function(o,e,t={}){let r=this.state.vacuumEntityId();!r||!o||await this.hass.callService($,Nr,{vacuum_entity_id:r,map_id:o,segment_id:e,...t},void 0,!0,!0)},a.setSegmentRoomLink=async function(o,e,t){let r=this.state.vacuumEntityId();if(!r||!o||!e)return null;let n=await this.callService($,Ur,{vacuum_entity_id:r,map_id:o,segment_id:e,room_id:t==null?null:String(t)},!0);return n?.response??n??null},a.setCompanionAnchor=async function(o,e,t,r){let n=this.state.vacuumEntityId();if(!n||!o||e==null)return null;let i={vacuum_entity_id:n,map_id:o,room_id:String(e)};t!=null&&(i.pct_x=Number(t)),r!=null&&(i.pct_y=Number(r));let s=await this.callService($,Wr,i,!0);return s?.response??s??null},a.setStallCapture=async function(o){let e=this.state.vacuumEntityId();if(!e)return null;let t=!!o;this.state.setStallCaptureOptimistic?.(t);try{let r=await this.callService($,Yr,{vacuum_entity_id:e,enabled:t},!0);return r?.response??r??null}catch(r){throw this.state.clearStallCaptureOptimistic?.(),r}},a.rotateLiveMap=async function(o){let e=this.state.vacuumEntityId();if(!e||!o)return null;let t=(Number(this.state.mapRotation?.()??0)+90)%360;this.state.setMapRotationOptimistic?.(t);let r=await this.callService($,qr,{vacuum_entity_id:e,map_id:o,rotation:t},!0);return r?.response??r??null},a.setHiddenRegions=async function(o){let e=this.state.vacuumEntityId();if(!e)return null;let t=Array.isArray(o)?o:[];this.state.setHiddenRegionsOptimistic?.(t);let r={vacuum_entity_id:e,regions:t},n=this.state.activeMapId?.();n&&(r.map_id=n);let i=await this.callService($,Jr,r,!0),s=i?.response??i??null;return s&&Array.isArray(s.hidden_regions)&&this.state.setHiddenRegionsOptimistic?.(s.hidden_regions),s},a.setMapOverlayVisibility=async function(o,e){let t=this.state.vacuumEntityId();if(!t||!o)return null;this.state.setOverlayVisibilityOptimistic?.(o,e);let r={vacuum_entity_id:t,visibility:{[o]:!!e}},n=this.state.activeMapId?.();n&&(r.map_id=n);let i=await this.callService($,Zr,r,!0);return i?.response??i??null},a.getMapRenderData=async function(){let o=this.state.vacuumEntityId();if(!o)return null;let e=await this.callService($,Xr,{vacuum_entity_id:o},!0);return e?.response??e??null},a.getMapLivePose=async function(){let o=this.state.vacuumEntityId();if(!o)return null;let e=await this.callService($,Qr,{vacuum_entity_id:o},!0);return e?.response??e??null},a.setSegmentationMode=async function(o,e){let t=this.state.vacuumEntityId();if(!t||!o)return null;let r=await this.callService($,Fr,{vacuum_entity_id:t,map_id:o,mode:e},!0);return r?.response??r??null},a.setCustomSegments=async function(o,e,t){let r=this.state.vacuumEntityId();if(!r||!o)return null;let n={vacuum_entity_id:r,map_id:o,segments:e};t?.width&&t?.height&&(n.backdrop_width=Math.round(t.width),n.backdrop_height=Math.round(t.height));let i=await this.callService($,Pr,n,!0);return i?.response??i??null},a.setActiveCustomLayout=async function(o,e){let t=this.state.vacuumEntityId();if(!t||!o)return null;let r=await this.callService($,Vr,{vacuum_entity_id:t,map_id:o,layout_id:e??null},!0);return r?.response??r??null},a.createCustomLayout=async function(o,e,t={}){let r=this.state.vacuumEntityId();if(!r||!o)return null;let n={vacuum_entity_id:r,map_id:o,name:e??""};t.backdropSource&&(n.backdrop_source=String(t.backdropSource));let i=await this.callService($,zr,n,!0);return i?.response??i??null},a.renameCustomLayout=async function(o,e,t){let r=this.state.vacuumEntityId();if(!r||!o||!e)return null;let n=await this.callService($,Br,{vacuum_entity_id:r,map_id:o,layout_id:e,name:t??""},!0);return n?.response??n??null},a.deleteCustomLayout=async function(o,e){let t=this.state.vacuumEntityId();if(!t||!o||!e)return null;let r=await this.callService($,jr,{vacuum_entity_id:t,map_id:o,layout_id:e},!0);return r?.response??r??null},a.setFurnishedArtPlacement=async function(o,e){let t=this.state.vacuumEntityId();if(!t||!o)return null;let r={vacuum_entity_id:t,map_id:o,scope:"home"};e==null?(r.tx=null,r.ty=null,r.scale=null,r.rotation=null):(r.tx=Number(e.tx??0),r.ty=Number(e.ty??0),r.scale=Number(e.scale??1),r.rotation=Number(e.rotation??0));let n=await this.callService($,Hr,r,!0);return n?.response??n??null},a.setFurnishedRenderMode=async function(o,e){let t=this.state.vacuumEntityId();if(!t||!o)return null;this.state.setFurnishedRenderModeOptimistic?.(e);let r=await this.callService($,Gr,{vacuum_entity_id:t,map_id:o,mode:e},!0);return r?.response??r??null}}function jn(a){a.toggleRoomEnabled=async function(o,e,t,r={}){if(!r.force&&this.state?.hasActiveRun?.())return;this.state.clearAppliedRunProfile?.();let n=this.state.findRoomSwitchEntityId(o,e);if(!n){console.warn(`[eufy-vacuum-command-center] Switch entity not found for room ${e} on map ${o}. Check that eufy_vacuum switch entities are loaded in HA. Available switches:`,this.state._findRoomSwitchEntities().map(i=>i.entityId));return}await this.callHA(t?"turn_off":"turn_on",n)},a.startCleaning=async function(o={}){let e=this.state.vacuumEntityId(),t=this.state.activeMapId();if(!e||!t)return;let r={vacuum_entity_id:e,map_id:t},n=await this.callService($,Ar,r,!0),i=n?.response??n;if(i&&this.state.setStartStatus(i),i?.blocked)return this.state.clearStartConfirmation(),i;let s={vacuum_entity_id:e,map_id:t};o.confirmReducedRun&&(s.confirm_reduced_run=!0),o.confirmToken&&(s.confirm_token=o.confirmToken),this.state.strictOrder?.()&&(s.strict_order=!0);let c=this.state.globalSettingsPayload?.()??{};Object.keys(c).length&&(s.global_settings=c);let d=this.state.globalSettingsByPhasePayload?.()??{};Object.keys(d).length&&(s.global_settings_by_phase=d),this.state.resetLiveTrail?.();let l=await this.callService($,Tr,s,!0),m=l?.response??l??{};if(m?.started===!1&&m?.reason==="confirmation_required")return this.state.setStartConfirmation(m?.preflight??i?.preflight??i??null,m?.confirm_token??null),m;if(m?.started===!1)return this.state.clearStartConfirmation(),m;this.state.clearStartConfirmation(),this.state.clearCancelRunConfirmation();let u=await this.runLearningEstimate({vacuum_entity_id:e,map_id:t,current_battery:this.state.batteryLevel()});if(this.state.setLearningEstimate(u??null),this.state.setLearningReanchored(null),this.state.setLearningCompletedRooms([]),this.state.setLearningNextRoom(null),this.state.setLearningJobActive(!1),this.state.beginLearningJob(),this.state.learningReanchored()){let _=await this.getNextLearningRoom({reanchored_estimate:this.state.learningReanchored()});this.state.setLearningNextRoom(_&&Object.keys(_).length?_:{})}return m??{started:!0}},a.retryMissedRooms=async function(o,e){if(!Array.isArray(o)||o.length===0)return;if(e!=null&&String(e)!==String(this.state.activeMapId()))return this.showServiceRefusalToast?.("map_mismatch"),{queued:!1,reason:"map_mismatch"};let t=this.state.getRoomsForActiveMap(),r=new Set(o.map(String));return await Promise.all(t.map(n=>{let i=r.has(String(n.id));return i&&!n.enabled?this.toggleRoomEnabled(n.mapId,n.id,!1,{force:!0}):!i&&n.enabled?this.toggleRoomEnabled(n.mapId,n.id,!0,{force:!0}):Promise.resolve()}))},a.clearQueue=async function(){let o=this.state.vacuumEntityId(),e=this.state.activeMapId();if(!o||!e)return;let t=this.state.getRoomsForActiveMap();await Promise.all(t.filter(r=>r.enabled).map(r=>this.toggleRoomEnabled(r.mapId,r.id,!0))),await this.callService($,wr,{vacuum_entity_id:o,map_id:e}),this.state.clearStartConfirmation(),this.state.clearCancelRunConfirmation(),this.state.clearLearningJobContext()},a.addQueueBreak=async function(o,e={}){let t=this.state.vacuumEntityId(),r=this.state.activeMapId();if(!t||!r)return;let n=this.state.enabledRoomCount?.()??0,i={vacuum_entity_id:t,map_id:r,break_type:o,after_index:e.afterIndex??Math.max(1,Math.floor(n/2))};o==="charge_wait"?i.target_battery_percent=e.targetBatteryPercent??90:i.wait_minutes=e.waitMinutes??20,await this.callService($,Sr,i)},a.addQueueZone=async function(o,e={}){let t=this.state.vacuumEntityId(),r=this.state.activeMapId();if(!t||!r)return;let n=(Array.isArray(o)?o:[]).map(String).filter(Boolean);if(!n.length)return;let i=this.state.enabledRoomCount?.()??0;await this.callService($,Rr,{vacuum_entity_id:t,map_id:r,after_index:e.afterIndex??Math.max(1,Math.floor(i/2)),zone_ids:n})},a.clearQueueBreaks=async function(){let o=this.state.vacuumEntityId(),e=this.state.activeMapId();!o||!e||await this.callService($,kr,{vacuum_entity_id:o,map_id:e})},a.removeQueueBreak=async function(o){let e=this.state.vacuumEntityId(),t=this.state.activeMapId();!e||!t||await this.callService($,xr,{vacuum_entity_id:e,map_id:t,index:o})},a.persistQueueBreaks=async function(o){let e=this.state.vacuumEntityId(),t=this.state.activeMapId();!e||!t||await this.callService($,Er,{vacuum_entity_id:e,map_id:t,breaks:Array.isArray(o)?o:[]})},a.updateQueueBreakParam=async function(o,{targetBatteryPercent:e,waitMinutes:t}={}){let r=this.state.dashboardSnapshot?.()?.queue_steps?.breaks;if(!Array.isArray(r))return;let n=r.map((i,s)=>{let c=i?.step||{},d={after_index:i?.after_index,break_type:c.type};return c.type==="charge_wait"?d.target_battery_percent=s===o&&e!=null?e:c.target_battery_percent:c.type==="wait"?d.wait_minutes=s===o&&t!=null?t:c.wait_minutes:c.type==="zone"&&(d.zone_ids=c.zone_ids),d});await this.persistQueueBreaks(n)},a.selectAllRooms=async function(){let o=this.state.getRoomsForActiveMap();await Promise.all(o.filter(e=>!e.enabled).map(e=>this.toggleRoomEnabled(e.mapId,e.id,!1)))},a.refreshRoomLearningEstimates=async function(o={}){let e=o.vacuum_entity_id??this.state.vacuumEntityId(),t=o.map_id??this.state.activeMapId();if(!e||!t)return null;let r=await this.callService($,"get_room_learning_estimates",{vacuum_entity_id:e,map_id:t},!0),n=r?.response??r??null;return n&&this.state.setRoomEstimates?.(n),n},a.updateRoomFields=async function(o,e={}){let t=this.state.vacuumEntityId(),r=this.state.activeMapId();if(!t||!r||o==null)return null;this.state.clearAppliedRunProfile?.();let n={...e};(n.water_level==null||String(n.water_level).trim()==="")&&delete n.water_level,(n.profile_name==null||String(n.profile_name).trim()==="")&&delete n.profile_name;let i={vacuum_entity_id:t,map_id:r,room_id:o,...n},s=await this.callService($,Ir,i,!0),c=s?.response??s??null;if(c)try{await this.refreshRoomLearningEstimates({vacuum_entity_id:t,map_id:r})}catch(d){console.warn("[eufy-vacuum-command-center] Failed to refresh room learning estimates after save",d)}return c},a.saveRoomEditor=async function(){let o=this.state.activeEditorRoom?.(),e=this.state.editorFields?.();if(!o||!e)return null;let t={clean_mode:e.clean_mode,fan_speed:e.fan_speed,clean_intensity:e.clean_intensity,clean_passes:e.clean_passes};return this.state.showWaterLevel()&&e.water_level!=null&&String(e.water_level).trim()!==""&&(t.water_level=e.water_level),this.state.showEdgeMopping()&&(t.edge_mopping=!!e.edge_mopping),t.color=pt(e.color),this.updateRoomFields(o.id,t)},a.applyRoomProfile=async function(o,e){return this.updateRoomFields(o,{profile_name:e})},a.saveRoomTransition=async function(o,e){return this.updateRoomFields(o,{is_transition:e})},a.saveRoomAccess=async function(o,e,t){return this.updateRoomFields(o,{grants_access_to:e,is_dock_room:t})},a.saveRoomRules=async function(o,e){return this.updateRoomFields(o,{rules:Array.isArray(e)?e:[]})},a.clearRoomAccessGraph=async function(){return this.callService("eufy_vacuum","set_room_access_graph",{vacuum_entity_id:this.state.vacuumEntityId(),map_id:this.state.activeMapId()},!0)},a.cancelActiveRun=async function(){let o=this.state.vacuumEntityId();if(!o)return;let e={vacuum_entity_id:o},t=this.state.activeMapId?.();t!=null&&(e.map_id=t),await this.callService("eufy_vacuum","cancel_active_job",e),this.state.clearCancelRunConfirmation?.(),this.state.clearStartConfirmation?.()},a.persistRoomOrdering=async function(o){if(this.state?.hasActiveRun?.())return;let e=this.state.activeMapId();!e||!Array.isArray(o)||(this.state.clearAppliedRunProfile?.(),await Promise.all(o.map(async(t,r)=>{let n=this.state.findRoomOrderNumberEntityId(e,t.id);n&&await this.callService("number","set_value",{entity_id:n,value:r+1})})))}}var yc="run_learning_estimate",wc="reanchor_learning_timeline",Sc="get_next_room",xc="get_room_learning_estimates",kc="get_dashboard_snapshot",Ec="get_incomplete_run_log",Rc="get_trouble_rooms_log",Ac="set_learning_processing",Tc="process_pending_runs";function Vn(a){a.getDashboardSnapshot=async function({vacuum_entity_id:o,map_id:e}={}){let t=o??this.state?.vacuumEntityId?.(),r=e??this.state?.activeMapId?.();if(!t||!r)return null;let n=await this.callService($,kc,{vacuum_entity_id:t,map_id:String(r)},!0);return n?.response??n},a.runLearningEstimate=async function({vacuum_entity_id:o,map_id:e,current_battery:t,started_at:r}={}){let n=o??this.state?.vacuumEntityId?.(),i=e??this.state?.activeMapId?.(),s=Number.isFinite(Number(t))?Number(t):this.state?.batteryLevel?.();if(!n||!i)return null;let c={vacuum_entity_id:n,map_id:String(i),current_battery:Number.isFinite(Number(s))?Number(s):0};r&&(c.started_at=String(r));let d=await this.callService($,yc,c,!0);return d?.response??d},a.reanchorLearningTimeline=async function({original_estimate:o,completed_rooms:e,reanchor_at:t,current_battery:r}={}){if(!o)return null;let n={original_estimate:o,completed_rooms:Array.isArray(e)?e:[],reanchor_at:t?String(t):new Date().toISOString()};if(r!=null){let s=Number(r);Number.isFinite(s)&&(n.current_battery=s)}let i=await this.callService($,wc,n,!0);return i?.response??i},a.getNextLearningRoom=async function({reanchored_estimate:o}={}){if(!o)return null;let e=await this.callService($,Sc,{reanchored_estimate:o},!0);return e?.response??e},a.getIncompleteRunLog=async function({vacuum_entity_id:o}={}){let e=o??this.state?.vacuumEntityId?.();if(!e)return null;let t=await this.callService($,Ec,{vacuum_entity_id:e},!0),r=t?.response??t;return!r||typeof r!="object"||!r.record_type?null:r},a.getTroubleRoomsLog=async function({vacuum_entity_id:o}={}){let e=o??this.state?.vacuumEntityId?.();if(!e)return null;let t=await this.callService($,Rc,{vacuum_entity_id:e},!0),r=t?.response??t;return!r||typeof r!="object"||!r.record_type?null:r},a.getRoomLearningEstimates=async function({vacuum_entity_id:o,map_id:e,current_battery:t}={}){let r=o??this.state?.vacuumEntityId?.(),n=e??this.state?.activeMapId?.();if(!r||!n)return null;let i={vacuum_entity_id:r,map_id:String(n)};if(t!=null){let c=Number(t);Number.isFinite(c)&&(i.current_battery=c)}let s=await this.callService($,xc,i,!0);return s?.response??s},a.setLearningProcessing=async function(o){return this.callService($,Ac,{enabled:!!o},!0)},a.processPendingRuns=async function(){return this.callService($,Tc,{},!0)}}var ot=class extends Yt{};tr(ot.prototype);vr(ot.prototype);br(ot.prototype);var Me=class extends ta{};yr(Me.prototype);tn(Me.prototype);an(Me.prototype);cn(Me.prototype);dn(Me.prototype);un(Me.prototype);pn(Me.prototype);kn(Me.prototype);En(Me.prototype);Rn(Me.prototype);var Ot=class extends oa{};Pn(Ot.prototype);var Ke=class extends na{};zn(Ke.prototype);Bn(Ke.prototype);jn(Ke.prototype);Vn(Ke.prototype);var Hn=new WeakMap;function Gn(a){a.$=function(o){return this.shadowRoot?.querySelector(o)??null},a.$all=function(o){return[...this.shadowRoot?.querySelectorAll(o)??[]]},a._on=function(o,e,t,r){if(o){if(o.dataset!==void 0){let n=`evccBound${e.charAt(0).toUpperCase()}${e.slice(1)}`;if(o.dataset[n]==="1")return;o.dataset[n]="1"}else{let n=Hn.get(o);if(n||(n=new Set,Hn.set(o,n)),n.has(e))return;n.add(e)}o.addEventListener(e,t,r)}},a._onAll=function(o,e,t,r){this.$all(o).forEach(n=>this._on(n,e,t,r))}}function Un(a,o){return(a??{})[o]!==!1}var Wn=`

  /* =========================================================
     VIEW TOGGLE STRIP
     ========================================================= */

  .evcc-rooms-view-toggle {
    display:     flex;
    gap:         4px;
    margin-left: auto;

    /* Wrapping is a property of THIS ROW, not of the mobile shell. The bar can
       carry up to eight controls (the map-only half appears with the map view),
       including two that are text-width, and it must survive any container
       narrower than their sum \u2014 a phone, a narrow Lovelace column, a split pane.
       Gating this on the mobile-shell attribute selector would leave every
       narrow host the shell still calls desktop overflowing off-screen.

       No flex-shrink:0 here: it pins the row at max-content, which is exactly
       what stops it wrapping. At widths where the row fits, wrap changes nothing,
       so desktop rendering is unaffected. */
    flex-wrap:   wrap;
    max-width:   100%;
  }

  .evcc-rooms-view-toggle-btn {
    display:         flex;
    align-items:     center;
    justify-content: center;
    width:           32px;
    height:          32px;
    padding:         0;
    border-radius:   8px;
    border:
      1px solid var(--evcc-border-default,
      rgba(255, 255, 255, 0.10));
    background:      transparent;
    color:
      var(--evcc-text-muted,
      rgba(240, 242, 245, 0.48));
    cursor:          pointer;
    transition:      background 150ms ease,
                     color 150ms ease,
                     border-color 150ms ease;
  }

  .evcc-rooms-view-toggle-btn:hover {
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.06));
    color:
      var(--evcc-text-secondary,
      rgba(240, 242, 245, 0.72));
  }

  .evcc-rooms-view-toggle-btn.active {
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.06));
    color:       var(--evcc-text-primary, #f0f2f5);
    border-color:
      var(--evcc-border-strong,
      rgba(255, 255, 255, 0.18));
  }

  /* =========================================================
     MAP VIEW CONTAINER
     ========================================================= */

  .evcc-map-view {
    display:        flex;
    flex-direction: column;
    flex:           1;
    min-height:     0;
    /* RTL EXEMPTION (load-bearing): the map is spatial \u2014 coordinate math, the
       canvas, absolutely-positioned robot/room/zone overlays, and drag-to-draw
       all assume an LTR frame. Force direction:ltr on the whole map surface so a
       card in an RTL language flips its CHROME but never mirrors the map. Map
       chrome intentionally stays physical (left/right in this file); the
       physical-direction lint allowlists map.js for exactly this reason.
       (RTL room-label TEXT still renders RTL within this LTR box \u2014 correct.) */
    direction:      ltr;
  }

  .evcc-map-container {
    position:      relative;
    width:         100%;
    aspect-ratio:  1;
    min-height:    240px;
    overflow:      hidden;
    border-radius: var(--evcc-radius-card, 12px);
    /* THE MAP FLOOR. Non-room pixels are transparent (see the render-canvas note below),
       so this colour is what reads as floor -- it is not chrome. --evcc-map-background is
       deliberately declared NOWHERE, so an unset theme falls straight through to
       --evcc-surface-panel and nothing moves; setting it detaches the floor from the
       panel surface that also paints base-station blocks, selects and hover states. */
    background:    var(--evcc-map-background, var(--evcc-surface-panel, #1c2127));
    isolation:     isolate;
  }

  .evcc-map-layers {
    position:         absolute;
    inset:            0;
    transform-origin: 0 0;
    will-change:      transform;
  }

  .evcc-map-image {
    display:            block;
    width:              100%;
    height:             100%;
    object-fit:         contain;
    user-select:        none;
    -webkit-user-drag:  none;
  }

  /* VA-rendered backdrop (Wave 1): the card draws the device room raster to this
     canvas. Shares .evcc-map-image (object-fit:contain \u2192 letterboxes the same as the
     live image, so the overlays align). Non-room pixels stay transparent \u2192 the
     container's themed background reads as floor. The canvas intrinsic size is set on
     draw (grid dims), so the contain ratio matches the device frame. */
  .evcc-map-render-canvas {
    image-rendering: auto;
  }

  /* =========================================================
     FURNISHED ART LAYER (Wave 1 \u2014 whole-home render over the live map)
     =========================================================
     The user's to-scale home art, placed as ONE rotated rect over the live base. A
     DISTINCT class from .evcc-map-image (D3) so the zone-confirm naturalWidth selector +
     selection scrim + hit-test never grab it. Like .evcc-map-selection-canvas it is
     absolute+inset:0 with NO z-index: emitted right AFTER the in-flow base <img> and
     BEFORE the .evcc-map-svg, so DOM paint order lands it ABOVE the base and BELOW the
     overlay SVG + robot/dock/path markers (z 6). object-fit:contain = the SAME letterbox
     the overlays assume, so an untransformed art exactly fills the overlay frame; the
     placement transform (translate/rotate/scale) is applied inline to THIS element only,
     about its centre, and rides the rotator's live_map_rotation for free. */
  .evcc-map-art {
    position:          absolute;
    inset:             0;
    width:             100%;
    height:            100%;
    object-fit:        contain;
    transform-origin:  50% 50%;
    pointer-events:    none;        /* display-only in the room view */
    user-select:       none;
    -webkit-user-drag: none;
  }
  /* Config view: the art is the alignment target \u2014 make it grabbable. */
  .evcc-map-art--editable {
    pointer-events: auto;
    cursor:         grab;
    touch-action:   none;           /* pointer-drag on touch without page scroll */
  }
  .evcc-map-art--dragging { cursor: grabbing; }
  /* While a compose shape is selected for placement, the editable art goes click-through so
     the empty-space tap reaches the compose layer (else the full-frame art blocks every
     segment placement). */
  .evcc-map-art--passthrough { pointer-events: none; }

  /* Base-fade by render mode: the live <img> stays MOUNTED always (D4 \u2014 anchors the
     overlay frame + keeps the camera poll alive); only its opacity changes. 'art' fades
     the base to ~0 (art full); 'blend' to ~0.45 (art over a ghost of the live map, the
     alignment view). 'live' leaves the base untouched (no class). */
  .evcc-map-image--furnished-art   { opacity: 0.02; }
  .evcc-map-image--furnished-blend { opacity: 0.45; }

  /* Furnished-art rotate controls: coarse (\xB190\xB0) / fine (\xB11\xB0) / micro (\xB10.1\xB0) buttons
     around a one-decimal readout, plus a fine-trim slider (\xB115\xB0 around the current angle).
     A wrap-flex row keeps all seven buttons in frame in the narrow side panel. */
  .evcc-map-furnished-rotate {
    display:     flex;
    flex-wrap:   wrap;
    align-items: center;
    gap:         4px;
  }
  .evcc-map-furnished-rotate-readout {
    min-width:  44px;
    text-align: center;
  }
  .evcc-map-furnished-trim {
    display:       flex;
    align-items:   center;
    gap:           8px;
    margin-top:    6px;
  }
  .evcc-map-furnished-rotate-slider {
    flex:         1 1 auto;
    min-width:    0;
    touch-action: none;   /* drag the trim on touch without scrolling the page */
    /* NATIVE CONTROL, SO accent-color IS THE WHOLE THEME HOOK. A range paints its
       track and thumb, and a checkbox its tick, from accent-color; with none
       declared the UA picks its own blue and the control ignores the card in every
       theme. Not a regression and not theme-specific -- it had never been themed. */
    accent-color: var(--evcc-accent, #3b82f6);
  }

  /* Live-map rotation wrapper: turns the whole content layer (backdrop image +
     segment SVG + labels + mascot) TOGETHER so overlays stay registered at every
     90\xB0 step. Sits INSIDE .evcc-map-layers (which owns zoom/pan, origin 0 0) with
     its own centre origin, so rotation and pan/zoom never fight; the square map
     container keeps a 90\xB0 turn fully in frame. --evcc-map-rotation (set inline by
     the renderer) lets labels + mascot counter-rotate upright. */
  .evcc-map-content-rotator {
    position:         absolute;
    inset:            0;
    transform-origin: 50% 50%;
    will-change:      transform;
    transition:       transform 0.2s ease;
  }

  .evcc-map-svg {
    position:       absolute;
    inset:          0;
    width:          100%;
    height:         100%;
    pointer-events: none;
  }

  /* =========================================================
     ZOOM TOOLBAR
     =========================================================
     Floating control bar pinned to the bottom-right of the
     map container. Sits above all other map layers; pointer
     events enabled so the buttons are clickable. The buttons
     drive state.applyMapZoom / state.resetMapTransform; the
     readout reflects state.mapZoom() as a percentage.
     ========================================================= */

  /* FLOOR PLACEMENT PANEL. Floats over the map on the LEFT, opposite the zoom
     toolbar, because it is the only control whose effect is the map itself -- the
     floor repaints under it on every press, so it has to sit beside the floor and
     not over it. Appears only when exactly one room is selected and its material is
     fitted; there is nothing to place otherwise. */
  .evcc-map-fit-panel {
    position:        absolute;
    left:            10px;
    bottom:          10px;
    max-width:       15rem;
    padding:         4px 6px;
    background:      var(--evcc-map-tooltip-bg, rgba(20, 30, 50, 0.85));
    border:          1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
    border-radius:   6px;
    backdrop-filter: blur(4px);
    z-index:         10;
    pointer-events:  auto;
    user-select:     none;
  }

  /* The section inside it is styled for the config SIDE PANEL, which is wider and
     opaque. Strip the chrome it brings so it reads as part of this panel rather than
     a card floating inside another card. */
  .evcc-map-fit-panel .evcc-map-config-section {
    margin:     0;
    padding:    0;
    border:     none;
    background: transparent;
  }

  .evcc-map-zoom-toolbar {
    position:        absolute;
    right:           10px;
    bottom:          10px;
    display:         flex;
    align-items:     center;
    gap:             4px;
    padding:         4px 6px;
    background:      var(--evcc-map-tooltip-bg, rgba(20, 30, 50, 0.85));
    border:          1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
    border-radius:   6px;
    backdrop-filter: blur(4px);
    z-index:         10;
    pointer-events:  auto;
    user-select:     none;
  }

  .evcc-map-zoom-btn {
    width:           28px;
    height:          28px;
    line-height:     1;
    font-size:       16px;
    font-weight:     600;
    color:           var(--evcc-map-tooltip-text, #fff);
    background:      var(--evcc-surface-action, rgba(255, 255, 255, 0.08));
    border:          1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
    border-radius:   4px;
    cursor:          pointer;
    display:         flex;
    align-items:     center;
    justify-content: center;
    transition:      background-color 0.15s ease, transform 0.05s ease;
  }
  .evcc-map-zoom-btn:hover {
    background:      var(--evcc-surface-action-hover, rgba(255, 255, 255, 0.18));
  }
  .evcc-map-zoom-btn:active {
    transform:       scale(0.93);
  }

  .evcc-map-zoom-readout {
    min-width:       42px;
    text-align:      center;
    font-size:       12px;
    color:           var(--evcc-map-tooltip-hint, rgba(255, 255, 255, 0.7));
    padding:         0 2px;
    font-variant-numeric: tabular-nums;
  }

  /* Map switcher \u2014 a native select in the toolbar (fork "Switch Map"); matches the
     toolbar buttons' tokens. Native <option> chrome stays browser-drawn. */
  .evcc-map-switch-select {
    max-width:       130px;
    height:          28px;
    font-size:       12px;
    color:           var(--evcc-map-tooltip-text, #fff);
    background:      var(--evcc-surface-action, rgba(255, 255, 255, 0.08));
    border:          1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
    border-radius:   4px;
    padding:         0 4px;
    cursor:          pointer;
  }
  .evcc-map-switch-select:hover {
    background:      var(--evcc-surface-action-hover, rgba(255, 255, 255, 0.18));
  }

  /* Post-map-switch safety banner \u2014 the coordinate frame is un-grounded until the
     robot re-localizes, so zone drawing is paused. Floats at the bottom-centre of the
     map; warning-toned border, with the power-user override button inline. */
  .evcc-map-frame-gate {
    position:        absolute;
    left:            50%;
    bottom:          12px;
    transform:       translateX(-50%);
    z-index:         5;
    display:         flex;
    align-items:     center;
    gap:             10px;
    max-width:       calc(100% - 24px);
    padding:         8px 12px;
    font-size:       12px;
    line-height:     1.35;
    color:           var(--evcc-map-tooltip-text, #fff);
    background:      var(--evcc-map-tooltip-bg, rgba(20, 20, 20, 0.92));
    border:          1px solid var(--evcc-sem-warning, #d97706);
    border-radius:   8px;
    box-shadow:      0 2px 10px rgba(0, 0, 0, 0.35);
  }
  .evcc-map-frame-gate-msg {
    flex:            1 1 auto;
  }
  .evcc-map-frame-gate-override {
    flex:            0 0 auto;
    white-space:     nowrap;
    height:          26px;
    padding:         0 10px;
    font-size:       12px;
    cursor:          pointer;
    color:           var(--evcc-map-tooltip-text, #fff);
    background:      var(--evcc-surface-action, rgba(255, 255, 255, 0.08));
    border:          1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
    border-radius:   4px;
  }
  .evcc-map-frame-gate-override:hover {
    background:      var(--evcc-surface-action-hover, rgba(255, 255, 255, 0.18));
  }

  /* =========================================================
     STALE MAP (CARD-2 clause 1 \u2014 RP-027's hold contract)
     =========================================================
     A held/stale map_state_source dims the whole content layer + shows a
     "last seen" badge, so a frozen last-known view never reads as confidently
     live. Dims .evcc-map-layers (image + overlays together), not the
     container background, so the themed panel bg stays full-strength. */
  .evcc-map-container--stale .evcc-map-layers {
    opacity:    0.5;
    filter:     saturate(0.7);
    transition: opacity 0.2s ease, filter 0.2s ease;
  }

  .evcc-map-stale-badge {
    position:            absolute;
    inset-inline-start:  10px;
    top:                 10px;
    z-index:             5;
    padding:             4px 10px;
    font-size:           12px;
    line-height:         1.35;
    color:               var(--evcc-map-tooltip-text, #fff);
    background:          var(--evcc-map-tooltip-bg, rgba(20, 20, 20, 0.92));
    border:              1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
    border-radius:       8px;
    box-shadow:          0 2px 10px rgba(0, 0, 0, 0.35);
  }

  /* =========================================================
     ZONE CLEAN (ad-hoc draw-a-box \u2192 clean)
     ========================================================= */

  /* Toolbar toggle, active state. */
  .evcc-map-zoom-btn--on {
    background:   var(--evcc-accent, #3b82f6);
    border-color: var(--evcc-accent, #3b82f6);
    color:        var(--evcc-text-on-accent, #fff);
  }

  /* In draw mode: crosshair cursor; segment polygons + labels stop intercepting
     the press so the rubber-band handler owns the drag. */
  .evcc-map-container--zone,
  .evcc-map-container--hide,
  .evcc-map-container--goto { cursor: crosshair; }
  /* The segment polygons + companion set pointer-events:all, which stays hittable
     even under a parent svg's pointer-events:none \u2014 so suppress the ACTUAL targets
     (higher specificity wins) so the rubber-band owns the press. */
  .evcc-map-container--zone .evcc-map-svg,
  .evcc-map-container--zone .evcc-map-polygon,
  .evcc-map-container--zone .evcc-map-animal,
  .evcc-map-container--zone .evcc-map-label,
  .evcc-map-container--hide .evcc-map-svg,
  .evcc-map-container--hide .evcc-map-polygon,
  .evcc-map-container--hide .evcc-map-animal,
  .evcc-map-container--hide .evcc-map-label,
  .evcc-map-container--goto .evcc-map-svg,
  .evcc-map-container--goto .evcc-map-polygon,
  .evcc-map-container--goto .evcc-map-animal,
  .evcc-map-container--goto .evcc-map-label { pointer-events: none !important; }

  /* Go-to: a single tap dispatches immediately (no rubber-band, no draft). The
     suppression above lets that tap reach the container from anywhere on the map;
     this pill tells the user the map is armed. */
  .evcc-goto-hint {
    position:       absolute;
    top:            8px;
    left:           50%;
    transform:      translateX(-50%);
    z-index:        6;
    padding:        4px 10px;
    border-radius:  999px;
    font-size:      0.75rem;
    font-weight:    600;
    white-space:    nowrap;
    pointer-events: none;
    color:          var(--evcc-text-on-accent, #fff);
    background:     var(--evcc-accent, #3b82f6);
    box-shadow:     0 2px 10px rgba(0, 0, 0, 0.35);
  }

  /* The in-progress drag box (dashed), positioned in pct of .evcc-map-layers. */
  .evcc-zone-draft {
    position:       absolute;
    box-sizing:     border-box;
    border:         2px dashed var(--evcc-accent, #3b82f6);
    background:     color-mix(in srgb, var(--evcc-accent, #3b82f6) 18%, transparent);
    border-radius:  2px;
    pointer-events: none;
    z-index:        4;
  }
  /* Committed zones (display-only; pointer-events off so more can be drawn over). */
  .evcc-zone-rect {
    position:       absolute;
    box-sizing:     border-box;
    border:         2px solid var(--evcc-accent, #3b82f6);
    background:     color-mix(in srgb, var(--evcc-accent, #3b82f6) 10%, transparent);
    border-radius:  2px;
    /* Light+dark CASING so the box reads over ANY room colour (incl. an accent-hued room
       where the accent border alone would vanish) \u2014 the map-route-casing trick: a white ring
       pops on dark rooms, the dark ring pops on light rooms, one is always visible. */
    box-shadow:     0 0 0 1px rgba(255, 255, 255, 0.85), 0 0 0 2px rgba(0, 0, 0, 0.55);
    pointer-events: none;
    z-index:        3;
  }
  .evcc-zone-rect-num {
    position:      absolute;
    top:           2px;
    left:          2px;
    font-size:     10px;
    font-weight:   700;
    line-height:   1;
    color:         #fff;  /* theme-lint-ignore: white on the neutral dark pill below \u2014 legible over any room color */
    background:     rgba(15, 18, 22, 0.85);   /* neutral dark pill \u2014 always legible on any room */  /* theme-lint-ignore: neutral dark pill \u2014 legible over any room color */
    border-radius: 3px;
    padding:       1px 4px;
  }

  /* HIDDEN REGIONS \u2014 user-drawn masks covering map noise (a porch off a room). Opaque map-bg
     fill so the area reads as "not mapped"; z-index 5 (rendered after labels) keeps it above
     the static map + labels but below the live robot/dock markers (z-index 6). */
  .evcc-hidden-region {
    position:       absolute;
    box-sizing:     border-box;
    background:     var(--evcc-surface-panel, #1c2127);
    z-index:        5;
    pointer-events: none;
  }
  /* While editing: a translucent tinted box (so you see what's under + that it's editable). */
  .evcc-hidden-region--edit {
    background:     color-mix(in srgb, var(--evcc-accent, #3b82f6) 20%, transparent);
    border:         2px dashed var(--evcc-accent, #3b82f6);
    border-radius:  2px;
  }
  .evcc-hidden-region-del {
    position:        absolute;
    top:             -9px;
    right:           -9px;
    width:           18px;
    height:          18px;
    padding:         0;
    font-size:       13px;
    line-height:     1;
    border:          none;
    border-radius:   50%;
    background:      var(--evcc-accent, #3b82f6);
    color:           var(--evcc-text-on-accent, #fff);
    cursor:          pointer;
    pointer-events:  auto;       /* the \xD7 stays clickable even though the mask isn't */
    display:         flex;
    align-items:     center;
    justify-content: center;
  }
  /* In-progress hide-draw box (dashed), in pct of .evcc-map-layers like the zone draft. */
  .evcc-hide-draft {
    position:       absolute;
    box-sizing:     border-box;
    border:         2px dashed var(--evcc-accent, #3b82f6);
    background:     rgba(120, 120, 130, 0.35);  /* theme-lint-ignore: neutral drawing-state fill \u2014 reads over any room color */
    border-radius:  2px;
    pointer-events: none;
    z-index:        6;
  }
  /* Hide-area tools row in the Map Layers panel. */
  .evcc-map-hide-tools {
    display:    flex;
    gap:        6px;
    margin-top: 8px;
  }
  .evcc-map-hide-btn {
    flex:          1;
    padding:       5px 8px;
    font-size:     12px;
    border:        1px solid var(--evcc-border-default);
    border-radius: 6px;
    background:    var(--evcc-surface-raised, #232a31);
    color:         var(--evcc-text-primary);
    cursor:        pointer;
  }
  .evcc-map-hide-btn--on {
    background:   var(--evcc-accent, #3b82f6);
    color:        var(--evcc-text-on-accent, #fff);
    border-color: var(--evcc-accent, #3b82f6);
  }
  .evcc-map-hide-btn--clear { flex: 0 0 auto; }

  /* Floating action bar over the map while drawing. */
  .evcc-zone-bar {
    position:      absolute;
    left:          50%;
    bottom:        10px;
    transform:     translateX(-50%);
    display:       flex;
    align-items:   center;
    gap:           8px;
    padding:       6px 10px;
    border-radius: 8px;
    background:    var(--evcc-surface-panel, rgba(20, 24, 30, 0.92));
    border:        1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
    box-shadow:    0 2px 10px rgba(0, 0, 0, 0.35);
    z-index:       5;
    max-width:     calc(100% - 20px);
  }
  .evcc-zone-bar-hint {
    font-size:   12px;
    color:       var(--evcc-map-tooltip-hint, rgba(255, 255, 255, 0.7));
    white-space: nowrap;
  }
  .evcc-zone-bar-btn {
    font-size:     12px;
    font-weight:   600;
    padding:       5px 10px;
    border-radius: 6px;
    cursor:        pointer;
    color:         var(--evcc-map-tooltip-text, #fff);
    background:    var(--evcc-surface-action, rgba(255, 255, 255, 0.08));
    border:        1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
  }
  .evcc-zone-bar-btn:hover {
    background:    var(--evcc-surface-action-hover, rgba(255, 255, 255, 0.18));
  }
  .evcc-zone-bar-btn--primary {
    background:    var(--evcc-accent, #3b82f6);
    border-color:  var(--evcc-accent, #3b82f6);
    color:         var(--evcc-text-on-accent, #fff);
  }
  .evcc-zone-bar-btn[disabled] {
    opacity: 0.45;
    cursor:  default;
  }

  /* Zone-clean panel lives in the right column under Run Profiles. The side column
     stacks the Run Profiles panel + the zone panel; the run-profiles panel keeps its
     natural height there (its workspace flex would otherwise stretch it vertically). */
  .evcc-rooms-sidecol {
    flex:           1 1 300px;
    min-width:      0;
    display:        flex;
    flex-direction: column;
    gap:            16px;
  }
  .evcc-rooms-sidecol > .evcc-run-profiles-panel {
    flex: 0 0 auto;
  }

  /* The floor-placement panel borrows .evcc-map-config-section for its internals (flex
     column + gap), but that class is a ROW in the map-config sidebar -- border-bottom,
     no background, no radius -- so on its own it rendered here as a bare block with a
     stray hairline. The chrome is re-established at this higher specificity rather than
     by renaming the shared internals, which the config view still needs as a row. */
  .evcc-rooms-sidecol > .evcc-floor-place-panel {
    flex:          0 0 auto;
    box-sizing:    border-box;
    padding:       14px;
    border-radius: var(--evcc-radius-panel, 16px);
    border:        1px solid var(--evcc-border-default);
    background:    var(--evcc-surface-panel, var(--evcc-panel-bg, #1c2127));
    box-shadow:    var(--evcc-shadow-card, 0 6px 14px rgba(0, 0, 0, 0.14));
  }

  /* The room picker. Wraps, because a map can carry ten rooms and the column is 300px. */
  .evcc-floor-place-rooms {
    display:   flex;
    flex-wrap: wrap;
    gap:       6px;
  }
  .evcc-zone-panel {
    box-sizing:     border-box;
    display:        flex;
    flex-direction: column;
    gap:            10px;
    padding:        12px;
    border-radius:  var(--evcc-radius-card, 12px);
    background:     var(--evcc-surface-panel, rgba(28, 33, 39, 0.92));
    border:         1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.12));
  }
  .evcc-zone-panel-title {
    font-size:   13px;
    font-weight: 700;
    color:       var(--evcc-map-tooltip-text, #fff);
  }
  .evcc-zone-panel-section {
    display:        flex;
    flex-direction: column;
    gap:            6px;
  }
  .evcc-zone-panel-section-title {
    font-size:      11px;
    font-weight:    600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color:          var(--evcc-map-tooltip-hint, rgba(255, 255, 255, 0.7));
  }
  .evcc-zone-panel-note {
    font-weight:    400;
    text-transform: none;
    letter-spacing: 0;
    opacity:        0.7;
  }
  .evcc-zone-panel-empty {
    font-size: 12px;
    color:     var(--evcc-map-tooltip-hint, rgba(255, 255, 255, 0.6));
  }
  .evcc-zone-setting {
    display:         flex;
    align-items:     center;
    justify-content: space-between;
    gap:             8px;
  }
  .evcc-zone-setting-label {
    font-size: 12px;
    color:     var(--evcc-map-tooltip-text, #fff);
  }
  .evcc-zone-setting-select {
    flex:          0 1 auto;
    max-width:     60%;
    font-size:     12px;
    padding:       3px 6px;
    border-radius: 6px;
    color:         var(--evcc-map-tooltip-text, #fff);
    background:    var(--evcc-surface-action, rgba(255, 255, 255, 0.08));
    border:        1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.15));
  }
  .evcc-zone-list {
    list-style:     none;
    margin:         0;
    padding:        0;
    display:        flex;
    flex-direction: column;
    gap:            3px;
    max-height:     160px;
    overflow-y:     auto;
  }
  .evcc-zone-list-item {
    display:         flex;
    align-items:     center;
    justify-content: space-between;
    gap:             8px;
    font-size:       12px;
    color:           var(--evcc-map-tooltip-text, #fff);
  }
  .evcc-zone-list-num {
    display:         inline-flex;
    align-items:     center;
    justify-content: center;
    min-width:       18px;
    height:          18px;
    font-size:       10px;
    font-weight:     700;
    color:           var(--evcc-text-on-accent, #fff);
    background:      var(--evcc-accent, #3b82f6);
    border-radius:   4px;
  }
  .evcc-zone-list-del {
    font-size:     12px;
    line-height:   1;
    cursor:        pointer;
    color:         var(--evcc-map-tooltip-hint, rgba(255, 255, 255, 0.7));
    background:    transparent;
    border:        none;
    padding:       2px 5px;
    border-radius: 4px;
  }
  .evcc-zone-list-del:hover {
    color:      var(--evcc-text-primary, #fff);
    background: var(--evcc-surface-action-hover, rgba(255, 255, 255, 0.18));
  }
  .evcc-zone-panel-actions {
    display:    flex;
    flex-wrap:  wrap;
    gap:        6px;
    margin-top: auto;
  }

  /* =========================================================
     ANIMAL SVG COMPANION
     =========================================================
     Positioned absolutely in .evcc-map-layers (same space as
     the labels and old presence dot).  The inner <animal-svg>
     handles its own shadow DOM; we just control the host box.
     ========================================================= */

  .evcc-map-animal {
    position:       absolute;
    /* width + height set inline by renderer (respects user scale) */
    /* Counter-rotate by the map rotation so the sprite stays upright while its
       anchor still rides the rotated map (var inherited from the content rotator). */
    transform:      translate(-50%, -50%) rotate(calc(-1 * var(--evcc-map-rotation, 0deg))) scaleX(var(--evcc-mascot-flip, 1));
    cursor:         grab;
    z-index:        10;
    pointer-events: all;
    touch-action:   none;   /* prevent scroll takeover during drag on touch */
    /* Drop shadow so the animal reads on any map colour */
    filter: drop-shadow(0 2px 6px rgba(0,0,0,0.65));
    transition:     filter 400ms ease, opacity 400ms ease;
  }

  /* Actively being dragged */
  .evcc-map-animal--dragging {
    cursor:     grabbing;
    transition: none;   /* suppress filter transition while moving */
  }

  /* Follow-robot mode: rides the live robot pixel. Ease left/top so it GLIDES to each
     new position instead of teleporting (esp. Roborock's ~16-30s polls \u2014 a smooth ~1s
     hop reads as intentional). Not draggable (it's tracking, not placeable). */
  .evcc-map-animal--following {
    cursor:     default;
    transition: filter 400ms ease, opacity 400ms ease, left 900ms ease, top 900ms ease, transform 350ms ease;
  }

  /* Direction-aware mirror (mascot physics). scaleX composes AFTER the upright
     counter-rotate, so it mirrors horizontally in screen space; easing the transform
     on --following lets the turn-around glide through scaleX(0) instead of snapping.
     Normal universe = faces travel; Moonwalk mode = faces backward. */
  .evcc-map-animal--flip { --evcc-mascot-flip: -1; }

  /* Docked / charging \u2014 gentle luminance + alpha breath pulse */
  .evcc-map-animal--pulse {
    animation: evcc-animal-pulse 3.5s ease-in-out infinite;
  }

  @keyframes evcc-animal-pulse {
    0%, 100% {
      filter: drop-shadow(0 2px 6px rgba(0,0,0,0.65))
              brightness(0.75) opacity(0.65);
    }
    45% {
      filter: drop-shadow(0 2px 8px rgba(0,0,0,0.55))
              brightness(1.05) opacity(1);
    }
  }

  /* =========================================================
     POLYGONS
     ========================================================= */

  .evcc-map-polygon {
    fill:           transparent;
    stroke:         none;
    cursor:         pointer;
    pointer-events: all;
    transition:     fill-opacity 150ms ease;
  }

  .evcc-map-polygon--selected {
    fill:         var(--seg-color);
    fill-opacity: 0.25;
  }

  /* =========================================================
     MAP LABELS (centroid overlays)
     ========================================================= */

  .evcc-map-label {
    position:       absolute;
    /* Counter-rotate so label text stays upright while its centroid rides the
       rotated map (var inherited from the content rotator). */
    transform:      translate(-50%, -50%) rotate(calc(-1 * var(--evcc-map-rotation, 0deg)));
    display:        flex;
    flex-direction: column;
    align-items:    center;
    gap:            3px;
    pointer-events: none;
    z-index:        5;
  }

  /* Segment name labels are drag-to-move (the device-room fallback labels keep the base
     pointer-events:none so taps fall through to select). touch-action:none so a touch
     drag moves the name instead of scrolling/panning the map. */
  .evcc-map-label--draggable {
    pointer-events: auto;
    cursor:         grab;
    touch-action:   none;
  }
  .evcc-map-label--dragging {
    cursor:  grabbing;
    z-index: 7;
  }

  .evcc-map-label-name {
    font-size:     0.82rem;
    font-weight:   700;
    color:         var(--evcc-map-label-text, #ffffff);
    /* Subtle dark pill behind the text: nearly invisible on the dark CV map
       (dark-on-dark), but a consistent bed for white text on light / photo
       custom backdrops (e.g. a near-white sky over green foliage). Both the
       background (alpha is the legibility knob) and the text colour are theme
       tokens \u2014 tune them in the Theme editor's "Map" group. The tight casing
       keeps edges crisp over busy mid-tones. */
    background:    var(--evcc-map-label-bg, rgba(15, 18, 22, 0.60));
    padding:       1px 7px;
    border-radius: 7px;
    text-shadow:   0 0 2px rgba(0, 0, 0, 0.85);
    white-space:   nowrap;
    line-height:   1.25;
    text-align:    center;
  }

  .evcc-map-label--selected .evcc-map-label-name {
    color: var(--evcc-map-label-text-selected, #ffffff);
  }

  .evcc-map-label-order {
    display:         flex;
    align-items:     center;
    justify-content: center;
    width:           16px;
    height:          16px;
    border-radius:   50%;
    background:      var(--evcc-accent, #3b82f6);
    color:           var(--evcc-map-label-order-text, #fff);
    font-size:       0.58rem;
    font-weight:     700;
    line-height:     1;
    box-shadow:      0 1px 4px rgba(0, 0, 0, 0.55);
  }

  /* =========================================================
     MAP_STATE_SOURCE DEVICE OVERLAYS (Wave 3c)
     ========================================================= */

  /* SVG layers \u2014 non-scaling-stroke keeps lines crisp under the 0\u2013100 viewBox. */
  .evcc-map-ov-current {
    fill:          var(--evcc-map-ov-current, rgba(0, 229, 255, 0.85));
    fill-opacity:  0.18;
    stroke:        var(--evcc-map-ov-current, rgba(0, 229, 255, 0.85));
    stroke-width:  2;
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }
  .evcc-map-ov-nogo, .evcc-map-ov-nomop, .evcc-map-ov-zone {
    fill-opacity:  0.18;
    stroke-width:  1.5;
    vector-effect: non-scaling-stroke;
    pointer-events: none;
  }
  .evcc-map-ov-nogo {
    fill:   var(--evcc-map-ov-nogo, rgba(255, 59, 48, 0.85));
    stroke: var(--evcc-map-ov-nogo, rgba(255, 59, 48, 0.85));
  }
  .evcc-map-ov-nomop {
    fill:   var(--evcc-map-ov-nomop, rgba(10, 132, 255, 0.85));
    stroke: var(--evcc-map-ov-nomop, rgba(10, 132, 255, 0.85));
  }
  .evcc-map-ov-zone {
    fill:             var(--evcc-map-ov-zone, rgba(52, 211, 153, 0.85));
    stroke:           var(--evcc-map-ov-zone, rgba(52, 211, 153, 0.85));
    stroke-dasharray: 4 2;
  }
  .evcc-map-ov-wall {
    stroke:         var(--evcc-map-ov-wall, rgba(255, 214, 10, 0.9));
    stroke-width:   3;
    stroke-linecap: round;
    vector-effect:  non-scaling-stroke;
    pointer-events: none;
  }
  .evcc-map-ov-path {
    fill:            none;
    stroke:          var(--evcc-map-ov-path, rgba(255, 255, 255, 0.8));
    stroke-width:    1.5;
    stroke-linejoin: round;
    stroke-linecap:  round;
    opacity:         0.8;
    vector-effect:   non-scaling-stroke;
    pointer-events:  none;
  }

  /* HTML markers \u2014 absolutely positioned in the rotator (turn with the map). */
  .evcc-map-ov-robot, .evcc-map-ov-dock, .evcc-map-ov-obstacle {
    position:       absolute;
    transform:      translate(-50%, -50%);
    pointer-events: none;
    z-index:        6;
  }
  .evcc-map-ov-dock {
    width:         10px;
    height:        10px;
    border-radius: 3px;
    background:    var(--evcc-map-ov-dock, #a3e635);
    box-shadow:    0 0 0 2px rgba(0, 0, 0, 0.5);
  }
  .evcc-map-ov-robot {
    width:         14px;
    height:        14px;
    border-radius: 50%;
    background:    var(--evcc-map-ov-robot, #00e5ff);
    box-shadow:    0 0 0 2px rgba(0, 0, 0, 0.5);
  }
  /* Heading triangle: points up at heading 0; the inline transform rotates it. */
  .evcc-map-ov-robot-arrow {
    display:           block;
    width:             0;
    height:            0;
    margin:            -9px 0 0 -6px;
    border-left:       6px solid transparent;
    border-right:      6px solid transparent;
    border-bottom:     12px solid var(--evcc-map-ov-robot, #00e5ff);
    transform-origin:  50% 100%;
    filter:            drop-shadow(0 0 2px rgba(0, 0, 0, 0.8));
  }
  .evcc-map-ov-obstacle {
    width:         8px;
    height:        8px;
    border-radius: 50%;
    background:    var(--evcc-map-ov-obstacle, rgba(251, 191, 36, 0.95));
    box-shadow:    0 0 0 1.5px rgba(0, 0, 0, 0.6);
  }
  .evcc-map-ov-obstacle--photo {
    box-shadow: 0 0 0 1.5px #fff, 0 0 5px var(--evcc-map-ov-obstacle, rgba(251, 191, 36, 0.95));
  }
  /* Area chips counter-rotate (like room labels) so the text stays upright. Draggable \u2014 pull
     the m\xB2 chip off the room-name label (saved per room, per map). */
  .evcc-map-ov-area {
    position:      absolute;
    transform:     translate(-50%, -50%) rotate(calc(-1 * var(--evcc-map-rotation, 0deg)));
    font-size:     0.66rem;
    font-weight:   600;
    color:         var(--evcc-map-ov-area-text, #ffffff);
    background:    var(--evcc-map-label-bg, rgba(15, 18, 22, 0.60));
    padding:       0 5px;
    border-radius: 6px;
    text-shadow:   0 0 2px rgba(0, 0, 0, 0.85);
    white-space:   nowrap;
    pointer-events: auto;       /* draggable */
    cursor:        move;
    touch-action:  none;        /* pointer drag on touch without page scroll */
    z-index:       5;
  }
  .evcc-map-ov-area--dragging { opacity: 0.85; cursor: grabbing; z-index: 7; }

  /* Saved zones \u2014 the user's named clean regions, drawn as their bbox. Distinct purple so
     they don't read as a device zone / hazard. Selected zones fill + solidify. */
  .evcc-map-ov-savedzone {
    fill:             var(--evcc-map-ov-savedzone, rgba(167, 139, 250, 0.85));
    fill-opacity:     0.14;
    stroke:           var(--evcc-map-ov-savedzone, rgba(167, 139, 250, 0.85));
    stroke-width:     1.5;
    stroke-dasharray: 5 3;
    vector-effect:    non-scaling-stroke;
    pointer-events:   none;
    /* Dark halo so the box reads over a same-hued room too (SVG casing-lite; the stroke colour
       is a theme token, but this keeps it visible whatever colour it \u2014 or the room \u2014 is). */
    filter:           drop-shadow(0 0 1px rgba(0, 0, 0, 0.9));
  }
  .evcc-map-ov-savedzone--selected {
    fill-opacity:     0.30;
    stroke-width:     2.5;
    stroke-dasharray: none;
  }
  .evcc-map-ov-savedzone-label {
    position:      absolute;
    transform:     translate(-50%, -50%) rotate(calc(-1 * var(--evcc-map-rotation, 0deg)));
    font-size:     0.64rem;
    font-weight:   700;
    color:         var(--evcc-map-ov-savedzone-text, #ffffff);
    background:    var(--evcc-map-label-bg, rgba(15, 18, 22, 0.60));
    padding:       0 5px;
    border-radius: 6px;
    text-shadow:   0 0 2px rgba(0, 0, 0, 0.85);
    white-space:   nowrap;
    pointer-events: none;
    z-index:       5;
  }
  .evcc-map-ov-savedzone-label--selected {
    outline: 1.5px solid var(--evcc-map-ov-savedzone, rgba(167, 139, 250, 0.95));
    outline-offset: 1px;
  }

  /* Auto-derived click-target SELECTION (subtractive): the scrim canvas dims UN-selected rooms
     per-pixel (exact shapes) right over the backdrop, so selected rooms stay bright with no
     overlap. Positioned like the backdrop (.evcc-map-image); just needs to be click-through. */
  .evcc-map-selection-canvas {
    position:       absolute;
    inset:          0;
    pointer-events: none;
    /* No z-index: as a positioned element emitted right after the backdrop and before the
       SVG, DOM order paints it ABOVE the (in-flow) backdrop and BELOW the SVG/labels. The
       backdrop .evcc-map-image is NOT positioned, so the scrim MUST be absolute+inset:0 to
       overlay it (else it lays out as a second in-flow block and gets clipped off-map). */
  }
  /* Clean-order badge on each selected room (bbox top-left); counter-rotates upright. */
  .evcc-map-ov-selnum {
    position:       absolute;
    transform:      translate(-2px, -2px) rotate(calc(-1 * var(--evcc-map-rotation, 0deg)));
    min-width:      16px;
    height:         16px;
    padding:        0 3px;
    box-sizing:     border-box;
    font-size:      10px;
    font-weight:    700;
    line-height:    16px;
    text-align:     center;
    color:          var(--evcc-text-on-accent, #fff);
    background:      var(--evcc-accent, #3b82f6);
    border-radius:  8px;
    pointer-events: none;
    z-index:        5;
  }
  /* =========================================================
     MAP LAYERS PANEL (Wave 3c overlay visibility toggles)
     ========================================================= */

  .evcc-map-layers-panel {
    flex:           0 0 auto;
    box-sizing:     border-box;
    display:        flex;
    flex-direction: column;
    gap:            8px;
    padding:        12px;
    border-radius:  var(--evcc-radius-card, 12px);
    background:     var(--evcc-surface-panel, rgba(28, 33, 39, 0.92));
    border:         1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.12));
  }
  .evcc-map-layers-title {
    font-size:   13px;
    font-weight: 700;
    color:       var(--evcc-map-tooltip-text, #fff);
  }
  .evcc-map-layers-hint {
    font-size: 11px;
    color:     var(--evcc-map-tooltip-hint, rgba(255, 255, 255, 0.6));
  }
  .evcc-map-layers-list {
    display:        flex;
    flex-direction: column;
    gap:            6px;
  }
  .evcc-map-layers-row {
    display:     flex;
    align-items: center;
    gap:         8px;
    font-size:   12.5px;
    color:       var(--evcc-map-tooltip-text, #fff);
    cursor:      pointer;
  }
  .evcc-map-layers-row input {
    cursor:       pointer;
    margin:       0;
    /* Same gap as the fine-trim range above: the overlay ticks were UA blue. */
    accent-color: var(--evcc-accent, #3b82f6);
  }

  /* =========================================================
     MAP TOOLTIP
     ========================================================= */

  .evcc-map-tooltip {
    position:       absolute;
    display:        none;
    flex-direction: column;
    gap:            2px;
    padding:        6px 10px;
    background:     var(--evcc-map-tooltip-bg, rgba(15, 18, 22, 0.88));
    backdrop-filter: blur(6px);
    border:         1px solid var(--evcc-map-tooltip-border, rgba(255, 255, 255, 0.12));
    border-radius:  8px;
    pointer-events: none;
    max-width:      180px;
    z-index:        10;
  }

  .evcc-map-tooltip--visible {
    display: flex;
  }

  .evcc-map-tooltip-label {
    font-size:   0.82rem;
    font-weight: 600;
    color:       var(--evcc-map-tooltip-text, #f0f2f5);
    white-space: nowrap;
  }

  .evcc-map-tooltip-hint {
    font-size: 0.72rem;
    color:     var(--evcc-map-tooltip-hint, rgba(240, 242, 245, 0.55));
    white-space: nowrap;
  }

  /* =========================================================
     UNAVAILABLE STATE
     ========================================================= */

  .evcc-map-unavailable {
    display:         flex;
    flex-direction:  column;
    align-items:     center;
    justify-content: center;
    gap:             8px;
    padding:         32px 20px;
    color:
      var(--evcc-text-secondary,
      rgba(240, 242, 245, 0.72));
    font-size:       0.88rem;
    text-align:      center;
  }

  .evcc-map-unavailable-hint {
    color:     var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
    font-size: 0.80rem;
  }

  /* =========================================================
     SELECTION BAR
     ========================================================= */

  .evcc-map-selection-bar {
    display:     flex;
    flex-wrap:   wrap;
    gap:         8px;
    padding:     10px 12px;
    background:  var(--evcc-surface-panel, #1c2127);
    border-top:
      1px solid var(--evcc-border-subtle,
      rgba(255, 255, 255, 0.08));
    flex-shrink: 0;
  }

  .evcc-map-chip {
    display:        flex;
    flex-direction: row;
    align-items:    center;
    gap:            8px;
    padding:        6px 12px;
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.06));
    border:
      1px solid var(--evcc-border-default,
      rgba(255, 255, 255, 0.10));
    border-radius: 8px;
    cursor:        pointer;
    user-select:   none;
    min-width:     68px;
    transition:    background 150ms ease, border-color 150ms ease;
    touch-action:  none;
  }

  .evcc-map-chip:hover {
    background:
      var(--evcc-surface-panel, #1c2127);
    border-color:
      var(--evcc-border-strong,
      rgba(255, 255, 255, 0.18));
  }

  .evcc-map-chip-order {
    display:         flex;
    align-items:     center;
    justify-content: center;
    width:           18px;
    height:          18px;
    border-radius:   50%;
    background:      var(--evcc-accent, #3b82f6);
    color:           var(--evcc-map-label-order-text, #fff);
    font-size:       0.68rem;
    font-weight:     700;
    flex-shrink:     0;
    line-height:     1;
  }

  .evcc-map-chip-body {
    display:        flex;
    flex-direction: column;
    gap:            2px;
    min-width:      0;
  }

  .evcc-map-chip-label {
    font-size:     0.82rem;
    font-weight:   600;
    color:         var(--evcc-text-primary, #f0f2f5);
    white-space:   nowrap;
    overflow:      hidden;
    text-overflow: ellipsis;
  }

  .evcc-map-chip-settings {
    font-size:   0.74rem;
    color:       var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
    white-space: nowrap;
  }

  /* =========================================================
     MAP CONFIG VIEW
     ========================================================= */

  .evcc-map-config-view {
    display:        flex;
    flex-direction: column;
    flex:           1;
    min-height:     0;
    gap:            0;
  }

  .evcc-map-config-body {
    display:    flex;
    flex:       1;
    min-height: 0;
  }

  .evcc-map-config-side-panel {
    display:        flex;
    flex-direction: column;
    width:          220px;
    flex-shrink:    0;
    overflow-y:     auto;
    border-left:
      1px solid var(--evcc-border-subtle,
      rgba(255, 255, 255, 0.08));
  }

  .evcc-map-config-header {
    display:         flex;
    align-items:     center;
    gap:             12px;
    padding:         10px 12px 8px;
    flex-shrink:     0;
    border-bottom:
      1px solid var(--evcc-border-subtle,
      rgba(255, 255, 255, 0.08));
  }

  .evcc-map-config-back {
    display:      flex;
    align-items:  center;
    gap:          6px;
    padding:      4px 10px 4px 6px;
    border-radius: 8px;
    border:
      1px solid var(--evcc-border-default,
      rgba(255, 255, 255, 0.10));
    background:   transparent;
    color:        var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    font-size:    0.82rem;
    cursor:       pointer;
    transition:   background 150ms ease, color 150ms ease;
  }

  .evcc-map-config-back:hover {
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.06));
    color: var(--evcc-text-primary, #f0f2f5);
  }

  .evcc-map-config-title {
    font-size:   0.88rem;
    font-weight: 600;
    color:       var(--evcc-text-primary, #f0f2f5);
  }

  .evcc-map-polygon--config {
    cursor:         pointer;
    pointer-events: all;
    transition:     filter 120ms ease;
  }

  .evcc-map-polygon--config:hover {
    filter: brightness(1.35);
  }

  .evcc-map-vertex-dot {
    transition: r 120ms ease, filter 120ms ease;
  }

  .evcc-map-vertex-dot:hover {
    filter: brightness(1.4);
  }

  .evcc-map-vertex-dot--selected {
    filter: drop-shadow(0 0 1px var(--evcc-map-vertex-selected-glow, rgba(255, 221, 0, 0.9)));
  }

  /* =========================================================
     CONFIG PANEL
     ========================================================= */

  .evcc-map-config-panel {
    display:        flex;
    flex-direction: column;
    gap:            0;
    flex-shrink:    0;
    border-top:
      1px solid var(--evcc-border-subtle,
      rgba(255, 255, 255, 0.08));
  }

  .evcc-map-config-section {
    display:        flex;
    flex-direction: column;
    gap:            10px;
    padding:        14px 12px;
    border-bottom:
      1px solid var(--evcc-border-subtle,
      rgba(255, 255, 255, 0.06));
  }

  .evcc-map-config-section--hint {
    color:     var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
    font-size: 0.82rem;
    align-items: center;
    padding: 12px;
  }

  .evcc-map-config-section-title {
    font-size:      0.72rem;
    font-weight:    600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color:          var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
  }

  .evcc-map-config-section-title em {
    font-style:     normal;
    font-weight:    700;
    color:          var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    text-transform: none;
    letter-spacing: normal;
  }

  /* CV / Custom layout picker (segmented control; wraps with many layouts) */
  .evcc-map-mode-toggle {
    display:   flex;
    flex-wrap: wrap;
    gap:       6px;
  }

  /* "Auto (CV) unavailable" note \u2014 shown when the optional science stack
     (numpy/Pillow/scipy) is missing, so Auto (CV) is hidden. */
  .evcc-map-cv-unavailable {
    margin-top:    8px;
    padding:       8px 10px;
    border-radius: 8px;
    border:        1px solid var(--evcc-border-default, rgba(255, 255, 255, 0.12));
    background:    var(--evcc-surface-raised, rgba(255, 255, 255, 0.04));
    color:         var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    font-size:     0.8rem;
    line-height:   1.4;
  }
  .evcc-map-cv-unavailable a {
    color: var(--evcc-accent, #3b9eff);
  }

  /* Layout-name input (create / rename a custom layout) */
  .evcc-map-config-input {
    flex:          1 1 8rem;
    min-width:     0;
    padding:       5px 9px;
    border-radius: 7px;
    border:        1px solid var(--evcc-border-default, rgba(255, 255, 255, 0.14));
    background:     var(--evcc-surface-input, rgba(255, 255, 255, 0.06));
    color:         var(--evcc-text-primary, #eef1f5);
    font-size:     0.82rem;
  }

  .evcc-map-mode-btn {
    flex:          1;
    padding:       7px 10px;
    border-radius: 8px;
    border:        1px solid var(--evcc-border-default, rgba(255, 255, 255, 0.12));
    background:    var(--evcc-surface-raised, rgba(255, 255, 255, 0.04));
    color:        var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    font-size:     0.82rem;
    font-weight:   600;
    cursor:        pointer;
    transition:    background 0.15s, border-color 0.15s, color 0.15s;
  }

  .evcc-map-mode-btn:hover {
    border-color: var(--evcc-accent, #00e5ff);
  }

  .evcc-map-mode-btn--active {
    background:   var(--evcc-accent-soft, rgba(0, 229, 255, 0.14));
    border-color: var(--evcc-accent, #00e5ff);
    color:        var(--evcc-text-primary, #f0f2f5);
  }

  /* Custom-segment composer */
  .evcc-compose-tools {
    display:   flex;
    /* Wrap the control buttons to the next line under long (translated) labels
       instead of running them off the side panel. */
    flex-wrap: wrap;
    gap:       6px;
  }

  /* Inside the composer, a long (translated) button label must wrap + the button
     must be allowed to shrink \u2014 the base .evcc-map-config-btn is nowrap +
     flex-shrink:0 (correct elsewhere), which would otherwise overflow the panel
     even once the row wraps. Scoped to the composer; no-op for English. */
  .evcc-compose-tools .evcc-map-config-btn {
    white-space:   normal;
    overflow-wrap: anywhere;
    flex-shrink:   1;
    min-width:     0;
  }

  .evcc-compose-shape {
    /* Stroke uses --evcc-grp (injected only on merged groups) so shapes that
       share a room share an outline colour; un-merged shapes keep the accent. */
    fill:           var(--evcc-accent-soft, rgba(0, 229, 255, 0.16));
    stroke:         var(--evcc-grp, var(--evcc-accent, #00e5ff));
    stroke-width:   0.5;
    cursor:         pointer;
    pointer-events: all;
  }

  .evcc-compose-shape--selected {
    fill:          var(--evcc-accent-soft, rgba(0, 229, 255, 0.30));
    stroke:        var(--evcc-map-compose-selected-stroke, #ffffff);
    stroke-width:  3;
    vector-effect: non-scaling-stroke;
  }

  /* Black halo drawn under .evcc-compose-shape--selected (emitted as a sibling in
     map.js renderer). 5px non-scaling under the 3px selection stroke leaves 1px of
     black on each side, so the bright outline survives a light custom-photo backdrop
     (black reads on light) while the bright core still reads on a dark CV map. */
  .evcc-compose-shape-halo {
    fill:           none;
    stroke:         #000;  /* theme-lint-ignore: compose selection halo \u2014 structural outline over any content */
    stroke-width:   5;
    vector-effect:  non-scaling-stroke;
    pointer-events: none;
  }

  /* Cutout: this shape carves a hole out of its merged room. Dashed + a warning
     tint so it reads as "subtracted" rather than filled. */
  .evcc-compose-shape--cut {
    fill:             var(--evcc-map-compose-cut-fill, rgba(255, 92, 92, 0.12));
    stroke-dasharray: 2 1.4;
  }
  .evcc-compose-shape--cut.evcc-compose-shape--selected {
    fill: var(--evcc-map-compose-cut-selected-fill, rgba(255, 92, 92, 0.20));
  }

  /* Custom backdrop fills the square exactly like the 0-100 draw grid, so a
     traced shape lines up with the picture (CV maps stay object-fit: contain). */
  .evcc-map-image--fill {
    object-fit: fill;
  }

  /* =========================================================
     VARIANT ROWS
     ========================================================= */

  .evcc-map-variant-row {
    display:     flex;
    align-items: center;
    gap:         8px;
  }

  .evcc-map-variant-info {
    display:        flex;
    flex-direction: column;
    gap:            1px;
    flex:           1;
    min-width:      0;
  }

  .evcc-map-variant-label {
    font-size:  0.82rem;
    font-weight: 600;
    color:      var(--evcc-text-primary, #f0f2f5);
  }

  .evcc-map-variant-hint {
    font-size: 0.72rem;
    color:     var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
    overflow:      hidden;
    text-overflow: ellipsis;
    white-space:   nowrap;
  }

  .evcc-map-variant-status {
    font-size:   0.74rem;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .evcc-map-variant-status--ok {
    color: var(--evcc-sem-success, #22c55e);
  }

  .evcc-map-variant-status--missing {
    color: var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
  }

  .evcc-map-config-analyze-row {
    display:         flex;
    align-items:     center;
    justify-content: space-between;
    gap:             8px;
    padding-top:     4px;
  }

  .evcc-map-config-seg-count {
    font-size: 0.80rem;
    color:     var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
  }

  .evcc-map-config-btn {
    padding:       5px 12px;
    border-radius: 8px;
    border:
      1px solid var(--evcc-border-default,
      rgba(255, 255, 255, 0.10));
    background:    transparent;
    color:         var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    font-size:     0.80rem;
    cursor:        pointer;
    white-space:   nowrap;
    flex-shrink:   0;
    transition:    background 150ms ease, color 150ms ease;
  }

  .evcc-map-config-btn:hover {
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.06));
    color: var(--evcc-text-primary, #f0f2f5);
  }

  .evcc-map-config-btn--primary {
    background:
      color-mix(in srgb, var(--evcc-accent, #3b82f6) 18%, transparent);
    color:
      var(--evcc-accent, #3b82f6);
    border-color:
      color-mix(in srgb, var(--evcc-accent, #3b82f6) 40%, transparent);
    font-weight: 600;
  }

  .evcc-map-config-btn--primary:hover {
    background:
      color-mix(in srgb, var(--evcc-accent, #3b82f6) 28%, transparent);
    color: var(--evcc-accent, #3b82f6);
  }

  .evcc-map-config-btn:disabled,
  .evcc-map-config-btn--busy {
    opacity: 0.55;
    cursor:  default;
  }

  /* Per-variant delete button \u2014 flatter, error-tinted treatment to
     keep the primary Upload button as the visual anchor of the row. */
  .evcc-map-config-btn--danger {
    background: color-mix(in srgb, var(--evcc-sem-error, #ef4444) 12%, transparent);
    color:      var(--evcc-sem-error, #ef4444);
    border-color: color-mix(in srgb, var(--evcc-sem-error, #ef4444) 36%, transparent);
  }

  .evcc-map-config-btn--danger:hover {
    background:   color-mix(in srgb, var(--evcc-sem-error, #ef4444) 22%, transparent);
    border-color: color-mix(in srgb, var(--evcc-sem-error, #ef4444) 56%, transparent);
  }

  /* Armed (second-click) state for the per-variant delete button.
     Solid error fill + pulse so the user can't mistake it for a
     primary action chip. Auto-clears after 5s (see bindings/map.js). */
  .evcc-map-config-btn--confirm {
    background:   var(--evcc-sem-error, #ef4444);
    color:        var(--evcc-text-on-accent, #fff);
    border-color: var(--evcc-sem-error, #ef4444);
    font-weight:  700;
    animation:    evcc-variant-delete-pulse 1.1s ease-in-out infinite;
  }

  @keyframes evcc-variant-delete-pulse {
    0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--evcc-sem-error, #ef4444) 55%, transparent); }
    50%      { box-shadow: 0 0 0 6px color-mix(in srgb, var(--evcc-sem-error, #ef4444) 0%, transparent); }
  }

  .evcc-map-action-status {
    font-size:   0.74rem;
    font-weight: 500;
    flex-shrink: 0;
  }

  .evcc-map-action-status--error {
    color: var(--evcc-sem-error, #ef4444);
  }

  /* =========================================================
     NUDGE PAD
     ========================================================= */

  .evcc-map-nudge-pad {
    display:        flex;
    flex-direction: column;
    align-items:    center;
    gap:            4px;
    align-self:     flex-start;
  }

  .evcc-map-nudge-row {
    display: flex;
    gap:     4px;
  }

  .evcc-map-nudge-btn {
    width:         36px;
    height:        36px;
    display:       flex;
    align-items:   center;
    justify-content: center;
    border-radius: 8px;
    border:
      1px solid var(--evcc-border-default,
      rgba(255, 255, 255, 0.10));
    background:    transparent;
    color:         var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    font-size:     1rem;
    cursor:        pointer;
    transition:    background 120ms ease;
  }

  .evcc-map-nudge-btn:hover {
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.08));
  }

  .evcc-map-nudge-btn:active {
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.14));
  }

  .evcc-map-nudge-btn--reset {
    color:        var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
    border-color: transparent;
    font-size:    0.9rem;
  }

  .evcc-map-config-adj-meta {
    font-size: 0.74rem;
    color:     var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
  }

  /* =========================================================
     EDGE ADJUST
     ========================================================= */

  .evcc-map-edge-grid {
    display:        flex;
    flex-direction: column;
    gap:            4px;
  }

  .evcc-map-edge-row {
    display:     flex;
    align-items: center;
    gap:         4px;
  }

  .evcc-map-edge-label {
    font-size:  0.72rem;
    color:      var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
    width:      44px;
    flex-shrink: 0;
  }

  .evcc-map-edge-val {
    font-size:   0.72rem;
    color:       var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    min-width:   28px;
    text-align:  center;
    flex-shrink: 0;
  }

  .evcc-map-nudge-btn--edge {
    width:     28px;
    height:    28px;
    font-size: 1rem;
    flex-shrink: 0;
  }

  /* =========================================================
     VERTEX ADJUST
     ========================================================= */

  .evcc-map-vertex-chips {
    display:   flex;
    flex-wrap: wrap;
    gap:       4px;
  }

  .evcc-map-vertex-chip {
    min-width:     24px;
    height:        24px;
    padding:       0 6px;
    border-radius: 6px;
    border:
      1px solid var(--evcc-border-default,
      rgba(255, 255, 255, 0.10));
    background:    transparent;
    color:         var(--evcc-text-muted, rgba(240, 242, 245, 0.48));
    font-size:     0.70rem;
    cursor:        pointer;
    transition:    background 120ms ease, color 120ms ease, border-color 120ms ease;
  }

  .evcc-map-vertex-chip:hover {
    background:
      var(--evcc-surface-input, rgba(255, 255, 255, 0.06));
    color: var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
  }

  .evcc-map-vertex-chip--selected {
    background:
      color-mix(in srgb, var(--evcc-accent, #3b82f6) 20%, transparent);
    color:        var(--evcc-accent, #3b82f6);
    border-color:
      color-mix(in srgb, var(--evcc-accent, #3b82f6) 45%, transparent);
    font-weight:  600;
  }

  .evcc-map-vertex-chip--adjusted {
    border-color:
      color-mix(in srgb, var(--evcc-sem-success, #22c55e) 40%, transparent);
  }

  .evcc-map-vertex-chip--selected.evcc-map-vertex-chip--adjusted {
    background:
      color-mix(in srgb, var(--evcc-sem-success, #22c55e) 20%, transparent);
    color:        var(--evcc-sem-success, #22c55e);
    border-color:
      color-mix(in srgb, var(--evcc-sem-success, #22c55e) 45%, transparent);
  }

  /* =========================================================
     ROOM ASSIGNMENT CHIPS
     ========================================================= */

  .evcc-map-room-assign-chips {
    display:   flex;
    flex-wrap: wrap;
    gap:       6px;
  }

  .evcc-map-room-assign-chip {
    padding:       5px 12px;
    border-radius: 8px;
    border:
      1px solid var(--evcc-border-default,
      rgba(255, 255, 255, 0.10));
    background:    transparent;
    color:         var(--evcc-text-secondary, rgba(240, 242, 245, 0.72));
    font-size:     0.80rem;
    cursor:        pointer;
    transition:    background 120ms ease, color 120ms ease, border-color 120ms ease;
  }

  .evcc-map-room-assign-chip:hover:not(:disabled) {
    background:
      var(--evcc-surface-input,
      rgba(255, 255, 255, 0.06));
    color:        var(--evcc-text-primary, #f0f2f5);
    border-color:
      var(--evcc-border-strong,
      rgba(255, 255, 255, 0.18));
  }

  .evcc-map-room-assign-chip--linked {
    background:
      color-mix(in srgb, var(--evcc-sem-success, #22c55e) 16%, transparent);
    color:        var(--evcc-sem-success, #22c55e);
    border-color:
      color-mix(in srgb, var(--evcc-sem-success, #22c55e) 38%, transparent);
    font-weight:  600;
  }

  .evcc-map-room-assign-chip--taken {
    opacity: 0.35;
    cursor:  default;
  }

  /* =========================================================
     CONFIGURE BUTTON IN INLINE MAP VIEW
     ========================================================= */

  .evcc-rooms-view-toggle-btn--configure {
    width:  auto;
    padding: 0 10px;
    gap:    6px;
    font-size: 0.76rem;
  }

  /* =========================================================
     ANIMAL SELECTOR IN MAP TOOLBAR
     ========================================================= */

  /* The mascot controls move as one unit through a wrapping row \u2014 see
     _renderMapAnimalControls for why. The gap is INHERITED rather than
     restated so the wrapper is spacing-invisible: each host keeps exactly
     the spacing it had before the group existed (the panel toggle bar at
     4px, 6px under the mobile shell; .map-mascot-bar at 6px). Restating a
     literal here would silently re-space one of them. */
  /* ISSUE #82 \u2014 collapsed companion row. Everything in the group hides EXCEPT the caret
     that collapses it; excluded by data-action so the user is never stranded without a
     control to expand it again. */
  .evcc-mascot-group--collapsed > :not([data-action="toggle-mascot-bar"]) {
    display: none;
  }

  .evcc-mascot-group {
    display:     flex;
    align-items: center;
    gap:         inherit;
    flex-wrap:   nowrap;
  }

  .evcc-rooms-animal-select {
    height:        32px;
    padding:       0 6px;
    border-radius: 8px;
    border:        1px solid var(--evcc-border-default, rgba(255,255,255,0.10));
    background:    transparent;
    color:         var(--evcc-text-secondary, rgba(240,242,245,0.72));
    font-size:     0.76rem;
    cursor:        pointer;
    outline:       none;
    flex-shrink:   0;
    /* Native <select> appearance for simplicity \u2014 themed via border/bg */
    -webkit-appearance: auto;
    appearance:    auto;
  }

  .evcc-rooms-animal-select:hover {
    border-color: var(--evcc-border-strong, rgba(255,255,255,0.18));
    color:        var(--evcc-text-primary, #f0f2f5);
  }

  .evcc-rooms-animal-select option {
    background: var(--evcc-surface-panel, #1c2127);
    color:      var(--evcc-text-primary, #f0f2f5);
  }

  /* =========================================================
     ANIMAL SCALE SLIDER
     ========================================================= */

  .evcc-rooms-animal-scale {
    width:       72px;
    height:      32px;
    flex-shrink: 0;
    cursor:      pointer;
    accent-color: var(--evcc-accent, #6366f1);
    /* keep the range input vertically centred in the toolbar row */
    align-self:  center;
  }
`;var Mc=`

  .evcc-chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--evcc-chip-gap, 6px);
  }

  .evcc-chip,
  .evcc-room-setting-chip,
  .evcc-room-status {
    display: inline-flex;
    align-items: center;
    justify-content: center;

    min-height: var(--evcc-chip-height, 24px);
    padding: var(--evcc-chip-padding, 5px 14px);

    border-radius: var(--evcc-chip-radius, 999px);
    border: 1px solid var(--evcc-chip-border, var(--evcc-border-default));

    background: var(--evcc-chip-bg, var(--evcc-surface-input));
    color: var(--evcc-chip-text, var(--evcc-text-secondary));

    font-size: var(--evcc-chip-font-size, 0.82rem);
    font-weight: var(--evcc-chip-font-weight, 500);

    line-height: 1;
    /* A PILL THAT CANNOT BREAK ITS OWN TEXT SETS A FLOOR NO CONTAINER CAN GET UNDER,
       and this card ships eighteen locales. nowrap was free in English and is not free
       in French: "Confirmer l'annulation" measures 342px at 1.0x and 426px at the 1.3x
       OS font scale, inside a 318px row, so .evcc-chips could not be made to fit by any
       amount of wrapping on the PARENT -- which the row already does. Three of the four
       remaining OpenDyslexic overflows were one chip each, in three different panels.

       Ellipsis was the other option and is worse: it hides the label, and because this
       probe skips anything with a non-visible overflow it would also have hidden the
       defect from the gate. A chip that fits is pixel-identical to before -- every
       English baseline is unchanged -- and one that does not takes a second line.
       line-height stays 1 deliberately: changing it would move every chip in the card,
       not just the ones that wrap. */
    white-space: normal;
    font-family: inherit;

    transition:
      background var(--evcc-transition-normal, 150ms ease),
      color var(--evcc-transition-normal, 150ms ease),
      border-color var(--evcc-transition-normal, 150ms ease),
      opacity var(--evcc-transition-normal, 150ms ease);
  }

  .evcc-chip {
    cursor: pointer;
  }

  /* Optional leading glyph on a chip (see BADGE_ICONS in renderers/review.js).
     Sized in em units so it tracks --evcc-chip-font-size and any user font
     scaling, instead of pinning to a px size the surrounding text has outgrown.

     margin-inline-end, not margin-right: the icon leads the text, so under
     ar/he the whole chip mirrors and the gap has to follow it to the other
     side. flex 0 0 auto keeps it from being squeezed when a translated label
     is long \u2014 the TEXT may wrap in filter rows, the glyph never shrinks.

     No colour declared on purpose: the SVG paints with currentColor, so it
     inherits whichever semantic token the chip's modifier class set.

     (No backticks in this comment \u2014 one would close the enclosing template
     literal and silently truncate every rule after it. That is the exact bug
     scripts/check-styles.mjs exists to catch, and it caught this one.) */
  .evcc-chip-icon {
    inline-size: 1em;
    block-size:  1em;
    flex:        0 0 auto;
    margin-inline-end: 0.4em;
  }

  /* Filter-chip rows carry long, must-stay-READABLE labels (you pick a filter by
     its text), so under translation they WRAP within the chip rather than
     truncate or push the row into horizontal overflow. Targeted at the filter
     rows only \u2014 the base .evcc-chip stays nowrap (per the layout decision);
     mirrors the searchable-filter rule in metrics.js. No-op for English (short
     filter labels fit one line), so the byte-pinned baselines are unchanged. */
  .evcc-metrics-filter-chips .evcc-chip,
  .evcc-review-filter-chips .evcc-chip {
    white-space:   normal;
    overflow-wrap: anywhere;
    max-width:     100%;
  }

  .evcc-chip:hover:not(:disabled):not(.active) {
    background: var(--evcc-chip-hover-bg, var(--evcc-surface-panel));
    color: var(--evcc-chip-hover-text, var(--evcc-text-primary));
    border-color: var(--evcc-chip-hover-border, var(--evcc-border-strong));
  }

  .evcc-chip.active {
    background: var(--evcc-chip-active-bg,
      color-mix(in srgb, var(--evcc-accent) 18%, transparent));
    color: var(--evcc-chip-active-text, var(--evcc-accent));
    border-color: var(--evcc-chip-active-border,
      color-mix(in srgb, var(--evcc-accent) 40%, transparent));
    font-weight: 600;
  }

  .evcc-chip:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .evcc-chip--icon {
    min-height: var(--evcc-chip-icon-height, 24px);
    padding: var(--evcc-chip-icon-padding, 4px 8px);
    font-size: var(--evcc-chip-icon-size, 0.8rem);
  }

  /* Native <select> option popup: Windows Chrome ignores the select's var-based bg and paints
     the OS-default (often white) popup, so light option text goes invisible (bad contrast).
     Pin a THEMED bg + text on the OPTION itself (which the popup DOES respect) \u2014 a card-wide
     floor for EVERY dropdown, adapting to light/dark via the tokens. A specific select can
     still override. This rule lands in both the card foundation and the modal host, since both
     interpolate sharedChipStyles; it supersedes the per-select copies (rooms-animal / ext-allrooms). */
  select option {
    background: var(--evcc-surface-panel, #1c2127);
    color: var(--evcc-text-primary, #f0f2f5);
  }
`,Ka=`
  /* anchor: CNVJMQTE */
  :host {

    /* =======================================================
       CANONICAL FOUNDATION TOKENS
       ======================================================= */

    /* Surfaces */
    /* anchor: CNRE7F7B */
    --evcc-surface-base:   var(--card-background-color, #1c2127);
    /* anchor: INYK0JCG  THE ONE LEAF A HOME ASSISTANT THEME CAN OVERRIDE.
       IN, NOT RN, AND THE FIRST CUT GOT THAT WRONG. RN is replica notation -- one
       rule deliberately implemented in MORE THAN ONE PLACE, whose copies must agree
       and which must be registered in docs/dev/00c-replicas.md. This rule lives in
       exactly one place, so the RN token declared a replica set with one primary and
       zero replicas; tests/test_replica_ratchet.py failed it twice, correctly, and
       it reached CI because "no .py changed, so the python suite still stands" is
       FALSE -- that ratchet reads source of any language, this file included.
       IN is the right class: an invariant the system must preserve across refactors,
       and IN's discipline is naming the input that reddens it, which is [SCO-2].

       NO BACKTICKS IN THIS COMMENT -- it lives inside the foundationTokens
       TEMPLATE LITERAL, so one backtick terminates the string and every style
       module fails to import. Cost: one check:styles cycle while writing it.

       ISSUE #83. A theme author set evcc-surface-card in their own HA theme and
       nothing happened, and they were right to expect it to work. The reason it
       cannot is structural rather than an oversight: this seed is a DERIVATION
       GRAPH -- ten roots that read HA's own variables, 29 surfaces computed from
       them -- and --evcc-surface-card is an OUTPUT of it, one step downstream of
       --card-background-color. A declared custom property always beats an
       inherited one, so deriving a token is the same act as closing it. That
       derivation is not optional: it is the #65 repair, without which every tint
       was a hardcoded white-alpha that rendered invisible on a light theme.

       --evcc-surface-card-override IS NEVER DECLARED, anywhere, and that is the
       whole mechanism. An undeclared custom property inherits freely, so a theme
       setting it on the document reaches this var() and wins; absent one, the
       second argument derives exactly as before. Existing installs are unaffected
       because nobody has it set.
       NOT a cycle: the two property names differ. Declaring --evcc-surface-card
       with a var() that reads --evcc-surface-card would reference the property
       being declared, which CSS resolves as a cycle and discards whole.

       WHY ONLY THIS LEAF, and why the override carries a DIFFERENT name than the
       one a theme author would guess. Making all 29 derived tokens overridable at
       their own names means deleting their declarations and moving each derivation
       into a var() fallback at every read site -- 2309 of them, 23 for this token
       alone -- and a missed site is SILENT: one surface quietly stops honouring the
       override. That is the replica-set shape this project keeps paying for. One
       line here cannot be partially applied. The seam generalises by the same
       one-line rule if a second leaf ever earns it; the shipped surface stays one.
       Gated by SCO-* in styles/surface-card-override.test.mjs (anchor INYK0JCG). */
    /* anchor: RNT9NEY2  the HA card-frame inputs -- the replica set
       --ha-card-background and --ha-card-border-color sit INSIDE these two declarations,
       the same shape --ha-card-border-radius already uses at --evcc-radius-card below.
       THIS IS THE ONLY PLACE EITHER NAME MAY BE READ. Reading one in a card's own chain
       is dead (these tokens are always declared, so a rung behind them never computes) or
       inverted (a rung ahead of them lets an HA theme beat a VA one). Pinned by [CFR-11].
       The VA editor writes --evcc-surface-card INLINE on the card host, and inline beats
       this :host rule, so this declaration computes only when no VA value exists:
       VA theme -> --evcc-surface-card-override -> HA ha-card-background -> HA
       card-background-color -> the literal. */
    --evcc-surface-card:   var(--evcc-surface-card-override, var(--ha-card-background, var(--evcc-surface-base)));

    /* anchor: RNS5JWBV  the OVERLAY INK -- the one question every tinted surface
       and border asks: "what colour do I tint the base WITH?"
       ISSUE #65. Every token below was a literal white-alpha, which is correct
       only while --evcc-surface-base is dark. But surface-base FOLLOWS HA
       (--card-background-color), so on a light HA theme the base went white and
       white-at-4-18%-over-white is WHITE: every border, control background,
       chip and raised panel rendered invisible. Text did not break in the same
       way because it already followed HA (--primary-text-color), which is why
       the card looked half-themed rather than obviously broken -- the reporter
       spent weeks assuming features were MISSING rather than unreadable.
       (#62: "I can't say whether this was due to it not being there or my not
       having found the UI element".)
       --primary-text-color is HA's own contrast-of-the-background, so deriving
       the ink from it inverts with the theme at no cost: near-white on a dark
       theme (what shipped), near-black on a light one. No mode detection, no
       media query, no second palette to keep in sync -- one definition that is
       already correct in both directions. A theme that overrides the ink moves
       every tint with it, which is the behaviour a theme author expects. */
    --evcc-overlay-ink:    var(--primary-text-color, #f0f2f5);

    --evcc-surface-panel:  color-mix(in srgb, var(--evcc-surface-base) 85%, var(--evcc-overlay-ink) 15%);
    --evcc-surface-raised: color-mix(in srgb, var(--evcc-surface-base) 92%, var(--evcc-overlay-ink) 8%);
    --evcc-surface-input:  color-mix(in srgb, var(--evcc-overlay-ink) 6%, transparent);
    --evcc-surface-overlay: rgba(0,0,0,0.4);
    --evcc-surface-subtle: color-mix(in srgb, var(--evcc-overlay-ink) 4%, transparent);
    --evcc-surface-hover:  color-mix(in srgb, var(--evcc-overlay-ink) 8%, transparent);
    --evcc-surface-chip:   color-mix(in srgb, var(--evcc-overlay-ink) 9%, transparent);
    --evcc-surface-action: color-mix(in srgb, var(--evcc-overlay-ink) 10%, transparent);
    --evcc-surface-action-hover: color-mix(in srgb, var(--evcc-overlay-ink) 18%, transparent);
    /* BLACK-ink on purpose, both of them: a scrim and a sunken well read as
       "recessed" in either theme, so these were never part of the #65 class. */
    --evcc-surface-sunken: rgba(0,0,0,0.18);
    --evcc-surface-warning: rgba(255,180,0,0.12);
    /* The success half of the same pair, added when the sequence-override row
       needed a confirmed-state box and found only the warning one. Same alphas
       as its sibling above and its partner below, so a success box and a
       warning box weigh the same on the card. Literal, like the warning pair --
       NOT derived from --evcc-sem-success: the warning surface is its own hue
       (255,180,0) rather than sem-warning's (245,166,35), and a set where one
       half tracks the semantic colour and the other does not is worse than
       either rule applied consistently. */
    --evcc-surface-success: rgba(76,175,110,0.12);

    /* Text */
    --evcc-text-primary:   var(--primary-text-color, #f0f2f5);
    --evcc-text-secondary: var(--secondary-text-color, rgba(240,242,245,0.72));
    --evcc-text-muted:     color-mix(in srgb, var(--evcc-text-primary) 58%, var(--evcc-surface-base));
    --evcc-text-strong:    var(--primary-text-color, #f0f2f5);
    --evcc-text-on-accent: #ffffff;

    /* Borders */
    --evcc-border-subtle:  color-mix(in srgb, var(--evcc-overlay-ink) 6%, transparent);
    /* REPLICA RNT9NEY2 -- the border half of the pair above, which carries the reasoning.
       DELIBERATELY WIDER THAN THE FRAME, and that is a ruling of his (2026-11-16): this
       token paints the card frame AND every other VA border, so an HA theme setting
       ha-card-border-color moves them together rather than leaving the frame disagreeing
       with the rows inside it. Frame-only is not reachable without the inversion described
       above. */
    --evcc-border-default: var(--ha-card-border-color, color-mix(in srgb, var(--evcc-overlay-ink) 10%, transparent));
    --evcc-border-strong:  color-mix(in srgb, var(--evcc-overlay-ink) 18%, transparent);
    --evcc-border-warning: rgba(255,180,0,0.35);
    --evcc-border-success: rgba(76,175,110,0.35);

    /* Accent */
    /* anchor: CNQ4HPFN */
    --evcc-accent: var(--accent-color, #3b82f6);
    --evcc-accent-soft: rgba(0,229,255,0.16);

    /* Generic semantics */
    /* anchor: RNCCB8J2  the SEMANTIC DEFAULT palette -- the replica set. harness/cvd/
       report.mjs hard-copies these four hexes as RGB triples to run the colour-vision
       contrast floor against them. Change a default here and the report keeps PASSING,
       about colours the product no longer ships -- a green accessibility result for a
       palette that does not exist. */
    --evcc-sem-success: var(--success-color, #4caf6e);
    --evcc-sem-warning: var(--warning-color, #f5a623);
    --evcc-sem-error:   var(--error-color,   #e05252);
    /* Info: a stable literal blue, NOT var(--info-color, \u2026) \u2014 HA's
       --info-color is theme-inconsistent (amber in some themes) and could
       collide with the warning hue. Used for reference/baseline states. */
    --evcc-sem-info:    #4a9fe0;

    /* Radius */
    --evcc-radius-card:  var(--ha-card-border-radius, 12px);
    --evcc-radius-inner: 8px;
    --evcc-radius-chip:  999px;

    /* Spacing */
    /* xs was referenced before it existed; 4px is the value that was already
       falling back, so the scale gains its missing member and nothing moves. */
    --evcc-space-xs: 4px;
    --evcc-space-sm: 8px;
    --evcc-space-md: 12px;
    --evcc-space-lg: 16px;

    --evcc-gap: var(--evcc-space-md);
    --evcc-pad: var(--evcc-space-lg);

    /* =======================================================
       BACKWARD COMPATIBILITY (DO NOT REMOVE YET)
       ======================================================= */

    /* An OUTPUT for anyone's own CSS to read, not an input. It was also registered
       as a "Card BG" editor control until 2026-11-16, which was wrong twice over:
       every read of it sat BEHIND the always-declared --evcc-surface-card, so the
       rung was unreachable, and it resolves TO that token anyway, so even reached it
       could not have shown a different colour. The control is gone; the alias stays
       because someone's custom CSS may read it. Do not register it again. */
    --evcc-card-bg:       var(--evcc-surface-card);
    --evcc-panel-bg:      var(--evcc-surface-panel);
    --evcc-bg-input:      var(--evcc-surface-input);

    /* Old status colors \u2192 mapped to semantics */
    --evcc-color-cleaning:  var(--evcc-sem-success);
    --evcc-color-docked:    var(--evcc-accent);
    --evcc-color-error:     var(--evcc-sem-error);
    --evcc-color-idle:      var(--evcc-text-secondary);

    /* =======================================================
       CHIP BASE TOKENS
       ======================================================= */

    --evcc-chip-height: 24px;
    --evcc-chip-padding: 5px 14px;
    --evcc-chip-radius: 999px;

    --evcc-chip-bg: var(--evcc-surface-input);
    --evcc-chip-border: var(--evcc-border-default);
    --evcc-chip-text: var(--evcc-text-secondary);

    --evcc-chip-hover-bg: var(--evcc-surface-panel);
    --evcc-chip-hover-text: var(--evcc-text-primary);
    --evcc-chip-hover-border: var(--evcc-border-strong);

    --evcc-chip-icon-height: 24px;
    --evcc-chip-icon-padding: 4px 8px;
    --evcc-chip-icon-size: 0.8rem;

    /* Motion */
    --evcc-transition-normal: 150ms ease;
  }

  /* REPLICA RNS5JWBV \u2014 primary: --evcc-overlay-ink above.
     THE ACCENT IS NOT A TINT, so it is not fixed by the ink.
     --evcc-accent is HA's own --accent-color. Measured on a real render: #03a9f4 scores
     6.48:1 on the dark base and 2.63:1 on the light one -- readable on dark, below even
     the large-text floor on light, on the active tab pill, "Create Profile", "Run" and
     the strict-order chip.
     Mixing it toward the ink UNCONDITIONALLY would fix light by also changing dark, where
     the ink is near-white: measured 35% takes dark from #03a9f4 to a washed #51bded, a
     visible change to every install that is working fine today. So the mix is applied
     ONLY on the light scheme, keyed off the attribute syncColourScheme() stamps from the
     colour actually rendered (styles/index.js) rather than prefers-color-scheme, which
     reports the OS and not the Home Assistant theme.
     35% because it is the first step that clears WCAG AA: 2.63 -> 4.82:1. The source is
     --accent-color, NOT --evcc-accent, which would be self-referential.
     A theme that sets --evcc-accent explicitly still wins: that lands as an inline
     property on the host and inline beats a :host() rule. */
  :host([data-evcc-scheme="light"]) {
    --evcc-accent: color-mix(in srgb, var(--accent-color, #3b82f6) 65%, var(--evcc-overlay-ink) 35%);
  }
`,xu=`

  :host {
    display: block;
    position: relative;
    height: 100%;
    min-height: 0;
  }

  /* PANEL MODE. height:100% needs a parent with a definite height, and
     ha-panel-custom does not give its child one \u2014 a panel is expected to size
     itself. Without this the shell collapses to content height (measured: 209px in
     a 780px viewport), which unpins the mobile nav and leaves the sticky header
     with no scroll container. As a dashboard CARD the host does supply a height, so
     this is scoped to the panel attribute rather than applied globally.

     --evcc-panel-offset is MEASURED (main.js:_syncPanelOffset) \u2014 where the host
     actually starts in the viewport. It replaces a guess: this integration
     registers through panel_custom with embed_iframe=False, so HA renders it in
     ha-panel-custom, which gives the panel the whole area and NO toolbar. The
     old header-height subtraction therefore removed ~56px for chrome that
     is not on screen, leaving that much dead space below the bottom nav.

     The --header-height chain stays as the fallback for the frame before the
     first measurement, and for any context where the toolbar IS drawn, so this
     degrades to the previous behaviour rather than to an overflow. */
  :host([data-evcc-panel]) {
    height: calc(100dvh - var(--evcc-panel-offset, var(--header-height, 56px)));
  }

${Ka}

  /* =========================================================
     RESET
     ========================================================= */

  *, *::before, *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  button {
    background: none;
    border: none;
    cursor: pointer;
    font: inherit;
    color: inherit;
  }

  ha-card {
    contain: none !important;
    overflow: hidden !important;
    height: 100%;
    min-height: 0;
  }

  /* =========================================================
     CARD SHELL \u2014 deliberately absent. Do not re-add .evcc-card.
     =========================================================
     R2-DEAD-4. There was a .evcc-card block here and NO element ever carried the
     class \u2014 the shell frame emits .evcc-shell (main.js). Every declaration in it
     was silently inert for the life of the block, so deleting it changes nothing
     that renders.

     It cost two fix rounds during live:FONT-1: the typeface read sat here, on a
     selector that matches nothing, which is why the faces stayed "unloaded" \u2014 no
     rendered text ever asked for the family. The real read now lives on
     .evcc-shell in styles/shell.js, pinned by TF-1 (the chain, a11y-first) and
     TF-7 (the markup side: main.js must still emit the class).

     Five declarations died with it and were never in effect: color, font-size
     14px, line-height 1.5, position relative, isolation isolate. If the shell
     SHOULD carry any of them, that is a deliberate visual change to make on
     .evcc-shell and eyeball \u2014 not a silent restore of this block. */

  /* =========================================================
     HEADER
     ========================================================= */

  .evcc-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--evcc-gap);
    padding: var(--evcc-pad) var(--evcc-pad) 0;
    flex-wrap: wrap;
  }

  .evcc-vacuum-name {
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.2;
  }

  .evcc-battery {
    font-size: 0.8rem;
    color: var(--evcc-text-secondary);
  }

  /* =========================================================
     STATUS BADGE
     ========================================================= */

  .evcc-status-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 8px;
    border-radius: 99px;
    font-size: 0.75rem;
    font-weight: 500;

    background: var(--evcc-surface-raised);
    color: var(--evcc-text-secondary);
    border: 1px solid var(--evcc-border-default);
  }

  /* =========================================================
     NAVIGATION
     ========================================================= */

  .evcc-tab {
    padding: 6px 14px;
    border-radius: var(--evcc-radius-chip);
    font-size: 0.85rem;
    color: var(--evcc-text-secondary);
    transition: background 0.15s, color 0.15s;
  }

  .evcc-tab:hover {
    background: var(--evcc-surface-raised);
    color: var(--evcc-text-primary);
  }

  .evcc-tab.active {
    background: var(--evcc-tab-active-bg,
      color-mix(in srgb, var(--evcc-accent) 18%, transparent));
    color: var(--evcc-tab-active-text, var(--evcc-accent));
    font-weight: 500;
  }

  .evcc-view {
    padding: var(--evcc-pad);
  }

  ${Mc}
`;var Cc="/eufy_vacuum/user_materials/catalog.json",Ic="/eufy_vacuum/user_materials",Lc="/eufy_vacuum/textures";function $t(a,o,e){let t=`--evcc-floor-${a}-${o}`;return e==="opacity"?`${t}-opacity`:t}function Dt(a){if(a==null)return null;let o=Number(a);return Number.isFinite(o)?o:null}function Oc(a,o){if(!a||typeof a!="object")return null;let e=typeof a.id=="string"?a.id:"";if(!e||!Array.isArray(a.layers)||!a.layers.length)return null;let t=o?`?v=${o}`:"",r=[];for(let i of a.layers){if(!i||typeof i.suffix!="string"||typeof i.path!="string")return null;let s=i.borrowed?`${Lc}/${i.path}${t}`:`${Ic}/${a.dir||e}/${i.path}${t}`;r.push({url:s,role:i.suffix,colorToken:$t(e,i.suffix,"color"),colorDefault:String(i.color),opacityToken:$t(e,i.suffix,"opacity"),opacityDefault:Number(i.opacity),primary:i.primary===!0,mapScale:Dt(i.scale),sampleM:Dt(i.sample_m)})}let n=r.find(i=>i.primary)||r[0];return{id:e,key:e,name:typeof a.name=="string"&&a.name?a.name:e,family:typeof a.family=="string"?a.family:null,scale:Dt(a.scale),entry:{opacityDefault:Dt(a.opacity)??.99,mapScale:Number.isFinite(Number(a.scale))&&Number(a.scale)>0?Number(a.scale):null,sampleM:Dt(a.sample_m),tileable:a.tileable===!0,layers:r,masks:r.map(i=>({url:i.url})),baseTexture:n?n.url:null,userMaterial:!0},presets:Array.isArray(a.presets)?a.presets:[]}}function qn(a,o,e){let t=[],r=[],n=[];for(let i of o||[]){let s=Oc(i,e);if(!s){r.push(String(i&&i.id));continue}if(Object.prototype.hasOwnProperty.call(a,s.key)){r.push(s.key);continue}a[s.key]=s.entry,t.push(s.key),n.push(s)}return{added:t,skipped:r,materials:n}}async function Yn(a){let o=a||(typeof fetch=="function"?fetch:null);if(!o)return[];try{let e=await o(Cc,{cache:"no-store"});if(!e||!e.ok)return[];let t=await e.json();return Array.isArray(t)?t:[]}catch{return[]}}var ia="evcc-user-materials-loaded",Za=[];function Kn(a){if(Za=Array.isArray(a)?a.filter(Boolean):[],typeof document<"u"&&document.dispatchEvent)try{document.dispatchEvent(new CustomEvent(ia))}catch{}return Za}function Xa(){return Za}var Dc=["App Shell & Typography","Cards & Surfaces","Borders & Shadows","Chips","Room Cards","Dashboard Cards","Dashboard Cards \u2014 Room","Dashboard Cards \u2014 Dashboard Mode","Dashboard Cards \u2014 Profile","Map","Floor Textures","Floor Textures \u2014 Tile","Floor Textures \u2014 Wood","Floor Textures \u2014 Marble","Floor Textures \u2014 Concrete","Floor Textures \u2014 Carpet Low","Floor Textures \u2014 Carpet High","Floor Textures \u2014 Granite","Queue & Ordering","Status, Confidence & Alerts","Learning & Metrics","Modals & Overlays"],$c=["Shared Foundations"];function Qa(a){return[...Dc,...a||[],...$c]}var Ru=Qa(["Cat","Dog","Raccoon","Parrot","Snake"].map(a=>`Animal Companion \u2014 ${a}`));var Zn=[De.color("--evcc-accent","Accent"),De.color("--evcc-accent-soft","Accent Soft"),De.color("--evcc-tab-active-bg","Tab Active BG"),De.color("--evcc-tab-active-border","Tab Active Border"),De.color("--evcc-tab-active-text","Tab Active Text"),De.color("--evcc-text-muted","Text Muted"),De.color("--evcc-text-on-accent","Text On Accent"),De.color("--evcc-text-primary","Text Primary"),De.color("--evcc-text-secondary","Text Secondary"),De.color("--evcc-text-strong","Text Strong")];var Xn=[ue.color("--evcc-bg-input","BG Input"),ue.size("--evcc-card-gap","Card Gap"),ue.size("--evcc-card-min-height","Card Min Height"),ue.size("--evcc-card-padding","Card Padding"),ue.color("--evcc-panel-bg","Panel BG"),ue.color("--evcc-surface-action","Surface Action"),ue.color("--evcc-surface-action-hover","Surface Action Hover"),ue.color("--evcc-surface-base","Surface Base"),ue.color("--evcc-surface-card","Surface Card"),ue.color("--evcc-surface-chip","Surface Chip"),ue.color("--evcc-surface-input","Surface Input"),ue.color("--evcc-surface-overlay","Surface Overlay"),ue.color("--evcc-surface-panel","Surface Panel"),ue.color("--evcc-surface-raised","Surface Raised"),ue.color("--evcc-surface-subtle","Surface Subtle"),ue.color("--evcc-surface-success","Surface Success"),ue.color("--evcc-surface-sunken","Surface Sunken"),ue.color("--evcc-surface-warning","Surface Warning")];var Qn=[Ye.color("--evcc-border-default","Border Default"),Ye.color("--evcc-border-strong","Border Strong"),Ye.color("--evcc-border-subtle","Border Subtle"),Ye.color("--evcc-border-success","Border Success"),Ye.color("--evcc-border-warning","Border Warning"),Ye.shadow("--evcc-shadow-card","Shadow Card"),Ye.shadow("--evcc-shadow-hover","Shadow Hover")];var Jn=[K.color("--evcc-chip-active-bg","Chip Active BG"),K.color("--evcc-chip-active-border","Chip Active Border"),K.color("--evcc-chip-active-text","Chip Active Text"),K.color("--evcc-chip-bg","Chip BG"),K.color("--evcc-chip-border","Chip Border"),K.color("--evcc-chip-excluded-bg","Chip Excluded BG"),K.color("--evcc-chip-excluded-border","Chip Excluded Border"),K.color("--evcc-chip-excluded-text","Chip Excluded Text"),K.size("--evcc-chip-font-size","Chip Font Size"),K.typography("--evcc-chip-font-weight","Chip Font Weight"),K.size("--evcc-chip-gap","Chip Gap"),K.size("--evcc-chip-height","Chip Height"),K.color("--evcc-chip-hover-bg","Chip Hover BG"),K.color("--evcc-chip-hover-border","Chip Hover Border"),K.color("--evcc-chip-hover-text","Chip Hover Text"),K.size("--evcc-chip-icon-height","Chip Icon Height"),K.size("--evcc-chip-icon-padding","Chip Icon Padding"),K.size("--evcc-chip-icon-size","Chip Icon Size"),K.color("--evcc-chip-included-bg","Chip Included BG"),K.color("--evcc-chip-included-border","Chip Included Border"),K.color("--evcc-chip-included-text","Chip Included Text"),K.color("--evcc-chip-neutral-bg","Chip Neutral BG"),K.size("--evcc-chip-padding","Chip Padding"),K.size("--evcc-chip-radius","Chip Radius"),K.color("--evcc-chip-success-bg","Chip Success BG"),K.color("--evcc-chip-success-border","Chip Success Border"),K.color("--evcc-chip-success-text","Chip Success Text"),K.color("--evcc-chip-text","Chip Text"),K.color("--evcc-chip-warning-bg","Chip Warning BG"),K.color("--evcc-chip-warning-border","Chip Warning Border"),K.color("--evcc-chip-warning-text","Chip Warning Text")];var ei=[Ae.color("--evcc-profile-chip-bg","Profile Chip BG"),Ae.color("--evcc-profile-chip-border","Profile Chip Border"),Ae.color("--evcc-profile-chip-custom-bg","Profile Chip Custom BG"),Ae.color("--evcc-profile-chip-custom-border","Profile Chip Custom Border"),Ae.color("--evcc-profile-chip-custom-text","Profile Chip Custom Text"),Ae.color("--evcc-profile-chip-text","Profile Chip Text"),Ae.color("--evcc-room-chip-bg","Room Chip BG"),Ae.color("--evcc-room-chip-border","Room Chip Border"),Ae.color("--evcc-room-chip-text","Room Chip Text"),Ae.number("--evcc-room-fill-opacity","Room Card Opacity"),Ae.size("--evcc-room-grid-columns","Room Grid Columns"),Ae.size("--evcc-room-grid-gap","Room Grid Gap"),Ae.size("--evcc-room-grid-min","Room Grid Min")];var sa="Dashboard Cards",Be=Q(sa,"size"),Ja=[Be.color("--evcc-card-frame-background","Frame Background"),Be.color("--evcc-card-frame-border-color","Frame Border Colour"),Be("--evcc-card-frame-border-width","Frame Border Width","size",{min:0,max:8,step:.5}),Be.shadow("--evcc-card-frame-shadow","Frame Shadow"),Be.lengths("--evcc-card-header-padding","Header Padding"),Be.lengths("--evcc-card-row-padding","Row Padding"),Be.lengths("--evcc-card-section-padding","Section Padding"),Be("--evcc-card-field-gap","Field Gap","size",{min:0,max:16,step:.5}),Be.shadow("--evcc-card-action-glow","Action Glow"),Be("--evcc-card-font-scale","Font Scale","number",{min:.5,max:2,step:.05})],Nc=Object.freeze(["room","dashboard","profile"]),Fc=new Map(Ja.map(a=>[a.key.replace("--evcc-card-",""),a])),Pc=Object.freeze({room:["frame-background","frame-border-color","frame-border-width","frame-shadow","action-glow","font-scale","header-padding","field-gap"],dashboard:["frame-background","frame-border-color","frame-border-width","frame-shadow","action-glow","font-scale","header-padding","field-gap","row-padding","section-padding"],profile:["frame-background","frame-border-color","frame-border-width","frame-shadow","action-glow","font-scale"]}),zc=Object.freeze({room:`${sa} \u2014 Room`,dashboard:`${sa} \u2014 Dashboard Mode`,profile:`${sa} \u2014 Profile`}),Bc=Object.freeze(["--evcc-card-room-frame-background","--evcc-card-room-frame-border-color","--evcc-card-room-frame-border-width","--evcc-card-room-frame-shadow","--evcc-card-room-action-glow","--evcc-card-room-font-scale","--evcc-card-room-header-padding","--evcc-card-room-field-gap","--evcc-card-dashboard-frame-background","--evcc-card-dashboard-frame-border-color","--evcc-card-dashboard-frame-border-width","--evcc-card-dashboard-frame-shadow","--evcc-card-dashboard-action-glow","--evcc-card-dashboard-font-scale","--evcc-card-dashboard-header-padding","--evcc-card-dashboard-field-gap","--evcc-card-dashboard-row-padding","--evcc-card-dashboard-section-padding","--evcc-card-profile-frame-background","--evcc-card-profile-frame-border-color","--evcc-card-profile-frame-border-width","--evcc-card-profile-frame-shadow","--evcc-card-profile-action-glow","--evcc-card-profile-font-scale"]);function jc(a){for(let o of Nc){let e=`--evcc-card-${o}-`;if(a.startsWith(e))return{id:o,thing:a.slice(e.length)}}throw new Error(`PER_CARD_KEYS: "${a}" names no known card id`)}var ti=Bc.map(a=>{let{id:o,thing:e}=jc(a),t=Fc.get(e);if(!t)throw new Error(`PER_CARD_KEYS: "${a}" has no shared token "${e}"`);if(!Pc[o].includes(e))throw new Error(`PER_CARD_KEYS: ${o} does not read "${e}"`);return Object.freeze({...t,key:a,group:zc[o]})});var ai=[W.color("--evcc-map-background","Map Background"),W.color("--evcc-map-label-bg","Map Label Background"),W.color("--evcc-map-label-text","Map Label Text"),W.color("--evcc-map-label-text-selected","Map Label Text (Selected)"),W.color("--evcc-map-label-order-text","Map Order Badge Text"),W.color("--evcc-map-tooltip-bg","Map Tooltip Background"),W.color("--evcc-map-tooltip-border","Map Tooltip Border"),W.color("--evcc-map-tooltip-text","Map Tooltip Text"),W.color("--evcc-map-tooltip-hint","Map Tooltip Hint Text"),W.color("--evcc-map-compose-selected-stroke","Composer Selected Outline"),W.color("--evcc-map-compose-cut-fill","Composer Cutout Fill"),W.color("--evcc-map-compose-cut-selected-fill","Composer Cutout Fill (Selected)"),W.color("--evcc-map-vertex-selected-glow","Composer Selected Vertex Glow"),W.color("--evcc-map-ov-current","Overlay: Current Room"),W.color("--evcc-map-ov-nogo","Overlay: No-Go Zone"),W.color("--evcc-map-ov-nomop","Overlay: No-Mop Zone"),W.color("--evcc-map-ov-wall","Overlay: Virtual Wall"),W.color("--evcc-map-ov-zone","Overlay: Saved Zone"),W.color("--evcc-map-ov-path","Overlay: Cleaning Path"),W.color("--evcc-map-ov-robot","Overlay: Robot Marker"),W.color("--evcc-map-ov-dock","Overlay: Dock Marker"),W.color("--evcc-map-ov-obstacle","Overlay: Obstacle Marker"),W.color("--evcc-map-ov-area-text","Overlay: Area Label Text"),W.color("--evcc-room-fill-1","Map Room Color 1"),W.color("--evcc-room-fill-2","Map Room Color 2"),W.color("--evcc-room-fill-3","Map Room Color 3"),W.color("--evcc-room-fill-4","Map Room Color 4"),W.color("--evcc-room-fill-5","Map Room Color 5"),W.color("--evcc-room-fill-6","Map Room Color 6"),W.color("--evcc-room-fill-7","Map Room Color 7"),W.color("--evcc-room-fill-8","Map Room Color 8"),W.color("--evcc-room-fill-9","Map Room Color 9"),W.color("--evcc-room-fill-10","Map Room Color 10"),W.color("--evcc-room-fill-11","Map Room Color 11"),W.color("--evcc-room-fill-12","Map Room Color 12")];var Nt=Q("Floor Textures","number"),rt=Q("Floor Textures \u2014 Tile","color"),bt=Q("Floor Textures \u2014 Wood","color"),Re=Q("Floor Textures \u2014 Marble","color"),Ft=Q("Floor Textures \u2014 Concrete","color"),Pt=Q("Floor Textures \u2014 Carpet Low","color"),zt=Q("Floor Textures \u2014 Carpet High","color"),Bt=Q("Floor Textures \u2014 Granite","color"),oi=[Nt.unit("--evcc-floor-textures-card-enabled","Card Textures Enabled (0/1)",{step:1}),Nt.unit("--evcc-floor-textures-map-enabled","Map Textures Enabled (0/1)",{step:1}),Nt.unit("--evcc-floor-texture-opacity-card","Card Texture Opacity (all)"),Nt.unit("--evcc-floor-texture-opacity-map","Map Texture Opacity (all)"),Nt.angle("--evcc-floor-texture-map-rotate","Map Texture Rotation (deg)"),rt.color("--evcc-floor-tile-base","Tile Base Color"),rt.color("--evcc-floor-tile-grout","Tile Grout Color"),rt.color("--evcc-floor-tile-accent","Tile Grout Line Color"),rt.unit("--evcc-floor-tile-opacity-card","Tile Card Opacity"),rt.unit("--evcc-floor-tile-face-opacity","Tile Base Layer Opacity"),rt.unit("--evcc-floor-tile-grout-opacity","Tile Grout Layer Opacity"),rt.unit("--evcc-floor-tile-line-opacity","Tile Grout Line Layer Opacity"),bt.color("--evcc-floor-wood-base","Wood Base Color"),bt.color("--evcc-floor-wood-accent","Wood Grain & Seam Color"),bt.unit("--evcc-floor-wood-opacity-card","Wood Card Opacity"),bt.unit("--evcc-floor-wood-depth-opacity","Wood Depth Layer Opacity"),bt.unit("--evcc-floor-wood-grain-opacity","Wood Grain Layer Opacity"),bt.unit("--evcc-floor-wood-seam-opacity","Wood Seam Layer Opacity"),Re.color("--evcc-floor-marble-base","Marble Base Color"),Re.color("--evcc-floor-marble-micro","Marble Micro Color"),Re.color("--evcc-floor-marble-accent","Marble Vein Color"),Re.unit("--evcc-floor-marble-opacity-card","Marble Card Opacity"),Re.unit("--evcc-floor-marble-base-opacity","Marble Base Layer Opacity"),Re.unit("--evcc-floor-marble-micro-opacity","Marble Micro Layer Opacity"),Re.unit("--evcc-floor-marble-vein-opacity","Marble Vein Opacity (master)"),Re.blur("--evcc-floor-marble-vein-blur","Marble Vein Blur (master, px)"),Re.signed("--evcc-floor-marble-vein-major-opacity","Marble Major Vein Opacity +/-"),Re.signed("--evcc-floor-marble-vein-minor-opacity","Marble Minor Vein Opacity +/-"),Re.signed("--evcc-floor-marble-vein-major-blur","Marble Major Vein Blur +/- (px)",{min:-32,max:32,step:.5}),Re.signed("--evcc-floor-marble-vein-minor-blur","Marble Minor Vein Blur +/- (px)",{min:-32,max:32,step:.5}),Re.signed("--evcc-floor-marble-vein-minor-light","Marble Minor Vein Lighten (L+)"),Re.unit("--evcc-floor-marble-vein-minor-chroma","Marble Minor Vein Saturation (xC)",{max:8}),Re.angle("--evcc-floor-marble-vein-minor-hue","Marble Minor Vein Hue Shift (deg)"),Ft.color("--evcc-floor-concrete-base","Concrete Base Color"),Ft.color("--evcc-floor-concrete-accent","Concrete Micro Color"),Ft.unit("--evcc-floor-concrete-opacity-card","Concrete Card Opacity"),Ft.unit("--evcc-floor-concrete-broad-opacity","Concrete Base Layer Opacity"),Ft.unit("--evcc-floor-concrete-micro-opacity","Concrete Micro Layer Opacity"),Pt.color("--evcc-floor-carpet-low-base","Carpet Low Base Color"),Pt.color("--evcc-floor-carpet-low-weave","Carpet Low Weave Color"),Pt.unit("--evcc-floor-carpet-low-opacity-card","Carpet Low Card Opacity"),Pt.unit("--evcc-floor-carpet-low-base-opacity","Carpet Low Base Layer Opacity"),Pt.unit("--evcc-floor-carpet-low-weave-opacity","Carpet Low Weave Layer Opacity"),zt.color("--evcc-floor-carpet-high-base","Carpet High Base Color"),zt.color("--evcc-floor-carpet-high-weave","Carpet High Weave Color"),zt.unit("--evcc-floor-carpet-high-opacity-card","Carpet High Card Opacity"),zt.unit("--evcc-floor-carpet-high-base-opacity","Carpet High Base Layer Opacity"),zt.unit("--evcc-floor-carpet-high-weave-opacity","Carpet High Weave Layer Opacity"),Bt.color("--evcc-floor-granite-light-base","Granite Base Color"),Bt.color("--evcc-floor-granite-light-aggregate","Granite Aggregate Color"),Bt.unit("--evcc-floor-granite-light-opacity-card","Granite Card Opacity"),Bt.unit("--evcc-floor-granite-light-base-opacity","Granite Base Layer Opacity"),Bt.unit("--evcc-floor-granite-light-aggregate-opacity","Granite Aggregate Layer Opacity")];function Vc(a){return String(a).split("-").filter(Boolean).map(o=>o.charAt(0).toUpperCase()+o.slice(1)).join(" ")}function ri(a){return`Floor Textures \u2014 ${a&&a.name||a&&a.id||""}`}function ni(a){let o=a&&a.id,e=a&&a.entry&&a.entry.layers;if(typeof o!="string"||!o||!Array.isArray(e)||!e.length)return[];let t=Q(ri(a),"color"),r=[];for(let n of e){let i=n&&n.role;if(typeof i!="string"||!i)continue;let s=Vc(i);r.push(t.color($t(o,i,"color"),`${s} Color`)),r.push(t.unit($t(o,i,"opacity"),`${s} Layer Opacity`))}return r}function ii(a){return(Array.isArray(a)?a:[]).flatMap(ni)}function si(a){return(Array.isArray(a)?a:[]).filter(o=>ni(o).length).map(ri)}var ci=[P.number("--evcc-drag-opacity","Drag Opacity"),P.number("--evcc-drag-scale","Drag Scale"),P.shadow("--evcc-drag-shadow","Drag Shadow"),P.color("--evcc-order-chip-bg","Order Chip BG"),P.color("--evcc-order-chip-border","Order Chip Border"),P.color("--evcc-order-chip-text","Order Chip Text"),P.color("--evcc-order-feedback-border","Order Feedback Border"),P.color("--evcc-order-target-outline","Order Target Outline"),P.text("--evcc-progress-complete","Progress Complete"),P.color("--evcc-progress-fill","Progress Fill"),P.color("--evcc-queue-chip-bg","Queue Chip BG"),P.color("--evcc-queue-chip-border","Queue Chip Border"),P.size("--evcc-queue-chip-gap","Queue Chip Gap"),P.color("--evcc-queue-chip-text","Queue Chip Text"),P.color("--evcc-queue-completed-bg","Queue Completed BG"),P.color("--evcc-queue-completed-border","Queue Completed Border"),P.number("--evcc-queue-completed-opacity","Queue Completed Opacity"),P.color("--evcc-queue-completed-text","Queue Completed Text"),P.color("--evcc-queue-current-bg","Queue Current BG"),P.color("--evcc-queue-current-border","Queue Current Border"),P.shadow("--evcc-queue-current-glow","Queue Current Glow"),P.color("--evcc-queue-current-text","Queue Current Text"),P.color("--evcc-queue-hover-bg","Queue Hover BG"),P.color("--evcc-queue-hover-border","Queue Hover Border"),P.color("--evcc-queue-hover-text","Queue Hover Text"),P.color("--evcc-queue-inferred-bg","Queue Inferred BG"),P.color("--evcc-queue-inferred-border","Queue Inferred Border"),P.shadow("--evcc-queue-inferred-glow","Queue Inferred Glow"),P.color("--evcc-queue-inferred-text","Queue Inferred Text"),P.color("--evcc-queue-order-bg","Queue Order BG"),P.color("--evcc-queue-order-border","Queue Order Border"),P.color("--evcc-queue-order-text","Queue Order Text"),P.color("--evcc-queue-pending-bg","Queue Pending BG"),P.color("--evcc-queue-pending-border","Queue Pending Border"),P.number("--evcc-queue-pending-opacity","Queue Pending Opacity"),P.color("--evcc-queue-pending-text","Queue Pending Text"),P.color("--evcc-queue-skipped-bg","Queue Skipped BG"),P.color("--evcc-queue-skipped-border","Queue Skipped Border"),P.color("--evcc-queue-skipped-text","Queue Skipped Text"),P.duration("--evcc-reorder-feedback-duration","Reorder Feedback Duration"),P.easing("--evcc-reorder-flip-easing","Reorder Flip Easing")];var li=[Z.color("--evcc-color-cleaning","Color Cleaning"),Z.color("--evcc-color-docked","Color Docked"),Z.color("--evcc-color-error","Color Error"),Z.color("--evcc-color-idle","Color Idle"),Z.color("--evcc-confidence-high-bg","Confidence High BG"),Z.color("--evcc-confidence-high-border","Confidence High Border"),Z.color("--evcc-confidence-high-text","Confidence High Text"),Z.color("--evcc-confidence-low-bg","Confidence Low BG"),Z.color("--evcc-confidence-low-border","Confidence Low Border"),Z.color("--evcc-confidence-low-text","Confidence Low Text"),Z.color("--evcc-confidence-medium-bg","Confidence Medium BG"),Z.color("--evcc-confidence-medium-border","Confidence Medium Border"),Z.color("--evcc-confidence-medium-text","Confidence Medium Text"),Z.color("--evcc-sem-error","Sem Error"),Z.color("--evcc-sem-info","Sem Info"),Z.color("--evcc-sem-success","Sem Success"),Z.color("--evcc-sem-warning","Sem Warning"),Z.color("--evcc-status-cleaning-bg","Status Cleaning BG"),Z.color("--evcc-status-cleaning-border","Status Cleaning Border"),Z.color("--evcc-status-cleaning-text","Status Cleaning Text"),Z.color("--evcc-status-dot-charging","Status Dot Charging"),Z.color("--evcc-status-dot-cleaning","Status Dot Cleaning"),Z.color("--evcc-status-dot-docked","Status Dot Docked"),Z.color("--evcc-status-dot-error","Status Dot Error"),Z.color("--evcc-status-dot-idle","Status Dot Idle"),Z.color("--evcc-status-dot-offline","Status Dot Offline"),Z.color("--evcc-status-dot-paused","Status Dot Paused"),Z.color("--evcc-status-dot-returning","Status Dot Returning"),Z.shadow("--evcc-status-dot-shadow","Status Dot Shadow"),Z.color("--evcc-status-dot-unavailable","Status Dot Unavailable"),Z.duration("--evcc-status-pulse-duration","Status Pulse Duration")];var di=[j.color("--evcc-estimate-default-bg","Estimate Default BG"),j.color("--evcc-estimate-default-border","Estimate Default Border"),j.color("--evcc-estimate-default-text","Estimate Default Text"),j.color("--evcc-estimate-learned-bg","Estimate Learned BG"),j.color("--evcc-estimate-learned-border","Estimate Learned Border"),j.color("--evcc-estimate-learned-text","Estimate Learned Text"),j.duration("--evcc-learning-anim-duration-fast","Learning Anim Duration Fast"),j.duration("--evcc-learning-anim-duration-normal","Learning Anim Duration Normal"),j.duration("--evcc-learning-anim-duration-slow","Learning Anim Duration Slow"),j.text("--evcc-learning-anim-ease","Learning Anim Ease"),j.size("--evcc-learning-chip-font-size","Learning Chip Font Size"),j.typography("--evcc-learning-chip-font-weight","Learning Chip Font Weight"),j.size("--evcc-learning-chip-radius","Learning Chip Radius"),j.color("--evcc-learning-confidence-high-bg","Learning Confidence High BG"),j.color("--evcc-learning-confidence-high-border","Learning Confidence High Border"),j.text("--evcc-learning-confidence-high-gradient","Learning Confidence High Gradient"),j.color("--evcc-learning-confidence-high-text","Learning Confidence High Text"),j.color("--evcc-learning-confidence-low-border","Learning Confidence Low Border"),j.text("--evcc-learning-confidence-low-gradient","Learning Confidence Low Gradient"),j.color("--evcc-learning-confidence-low-text","Learning Confidence Low Text"),j.color("--evcc-learning-confidence-medium-bg","Learning Confidence Medium BG"),j.color("--evcc-learning-confidence-medium-border","Learning Confidence Medium Border"),j.text("--evcc-learning-confidence-medium-gradient","Learning Confidence Medium Gradient"),j.color("--evcc-learning-confidence-medium-text","Learning Confidence Medium Text"),j.color("--evcc-learning-confidence-neutral-border","Learning Confidence Neutral Border"),j.text("--evcc-learning-confidence-neutral-gradient","Learning Confidence Neutral Gradient"),j.color("--evcc-learning-confidence-neutral-text","Learning Confidence Neutral Text"),j.color("--evcc-learning-note-text","Learning Note Text"),j.color("--evcc-learning-panel-bg","Learning Panel BG"),j.color("--evcc-learning-panel-border","Learning Panel Border"),j.shadow("--evcc-learning-panel-shadow","Learning Panel Shadow"),j.color("--evcc-learning-reanchor-border","Learning Reanchor Border"),j.color("--evcc-learning-reanchor-highlight","Learning Reanchor Highlight"),j.color("--evcc-learning-text-muted","Learning Text Muted"),j.color("--evcc-learning-text-primary","Learning Text Primary"),j.color("--evcc-learning-text-secondary","Learning Text Secondary"),j.color("--evcc-learning-warning-text","Learning Warning Text")];var ui=[H.color("--evcc-modal-accent","Modal Accent"),H.color("--evcc-modal-accent-bg","Modal Accent BG"),H.color("--evcc-modal-accent-border","Modal Accent Border"),H.color("--evcc-modal-accent-text","Modal Accent Text"),H.color("--evcc-modal-backdrop-bg","Modal Backdrop BG"),H.number("--evcc-modal-backdrop-blur","Modal Backdrop Blur"),H.color("--evcc-modal-bg","Modal BG"),H.color("--evcc-modal-border","Modal Border"),H.color("--evcc-modal-border-default","Modal Border Default"),H.color("--evcc-modal-border-strong","Modal Border Strong"),H.color("--evcc-modal-border-subtle","Modal Border Subtle"),H.color("--evcc-modal-chip-active-bg","Modal Chip Active BG"),H.color("--evcc-modal-chip-active-border","Modal Chip Active Border"),H.color("--evcc-modal-chip-active-text","Modal Chip Active Text"),H.color("--evcc-modal-chip-bg","Modal Chip BG"),H.color("--evcc-modal-chip-border","Modal Chip Border"),H.color("--evcc-modal-chip-hover-bg","Modal Chip Hover BG"),H.color("--evcc-modal-chip-hover-border","Modal Chip Hover Border"),H.color("--evcc-modal-chip-hover-text","Modal Chip Hover Text"),H.color("--evcc-modal-chip-text","Modal Chip Text"),H.color("--evcc-modal-footer-bg","Modal Footer BG"),H.color("--evcc-modal-header-bg","Modal Header BG"),H.color("--evcc-modal-input-bg","Modal Input BG"),H.size("--evcc-modal-padding","Modal Padding"),H.size("--evcc-modal-radius","Modal Radius"),H.size("--evcc-modal-section-gap","Modal Section Gap"),H.shadow("--evcc-modal-shadow","Modal Shadow"),H.color("--evcc-modal-surface-input","Modal Surface Input"),H.color("--evcc-modal-surface-panel","Modal Surface Panel"),H.color("--evcc-modal-surface-section","Modal Surface Section"),H.color("--evcc-modal-text-muted","Modal Text Muted"),H.color("--evcc-modal-text-primary","Modal Text Primary"),H.color("--evcc-modal-text-secondary","Modal Text Secondary"),H.color("--evcc-modal-warning-bg","Modal Warning BG"),H.color("--evcc-modal-warning-border","Modal Warning Border"),H.color("--evcc-modal-warning-text","Modal Warning Text")];var mi=[ye.typography("--evcc-font-family","Font Family"),ye.size("--evcc-gap","Gap"),ye.size("--evcc-grid-gap","Grid Gap"),ye.motion("--evcc-hover-lift","Hover Lift"),ye.size("--evcc-pad","Pad"),ye.number("--evcc-press-scale","Press Scale"),ye.size("--evcc-radius-card","Radius Card"),ye.size("--evcc-radius-chip","Radius Chip"),ye.size("--evcc-radius-inner","Radius Inner"),ye.size("--evcc-radius-panel","Radius Panel"),ye.size("--evcc-section-gap","Section Gap"),ye.lengths("--evcc-space-lg","Space Lg"),ye.lengths("--evcc-space-md","Space Md"),ye.lengths("--evcc-space-sm","Space Sm"),ye.lengths("--evcc-space-xs","Space Xs"),ye.motion("--evcc-transition-normal","Transition Normal")];var Hc=[Zn,Xn,Qn,Jn,ei,Ja,ti,ai,oi,ci,li,di,ui],Gc=[mi],Uc=["cat","dog","fox","raccoon","parrot","snake"];function Wc(){try{let a=typeof window<"u"&&window.AnimalSVG?.list?window.AnimalSVG.list():null;if(Array.isArray(a)&&a.length>0)return a}catch{}return Uc}function qc(a){let o=new Set;for(let e of a){let t=String(e?.key??"");if(!t)throw new Error("[theme-tokens] Registry entry is missing key.");if(o.has(t))throw new Error(`[theme-tokens] Duplicate token key detected: ${t}`);o.add(t)}}var Yc=[],Kc={},Zc={},Xc=[];function ca(){let a=Wc(),{parent:o,perAnimal:e}=ur(a),t=e.flatMap(d=>d.tokens),r=ii(Xa()),i=[...Hc,o,t,...Gc,r].flat();qc(i);let s=mr(a),c=Qa(s).concat(si(Xa()));Yc=i,Kc=Object.freeze(Object.fromEntries(i.map(d=>[d.key,d]))),Zc=Object.freeze(c.reduce((d,l)=>(d[l]=i.filter(m=>m.group===l),d),{})),Xc=c}function _i(){ca()}ca();typeof document<"u"&&document.addEventListener&&(document.addEventListener("animal-svg-registered",()=>{try{ca()}catch(a){console.warn("[theme-tokens] rebuild on animal-svg-registered failed:",a)}}),document.addEventListener(ia,()=>{try{ca()}catch(a){console.warn(`[theme-tokens] rebuild on ${ia} failed:`,a)}}));var la=null;function pi(a,o){if(la)return la;let e=a||"eufy-vacuum";return la=Yn(o).then(t=>{if(!t||!t.length)return[];let{added:r,skipped:n,materials:i}=qn(Se,t);return n.length&&console.warn(`[${e}] drop-in material(s) skipped:`,n.join(", ")),r.length?(Kn(i),_i(),r):[]}).catch(t=>(console.warn(`[${e}] drop-in materials failed to load:`,t),[])),la}Mn();var Qc="/eufy_vacuum/frontend/animal-svg/manifest.js",hi=!1,Jc=`
  .evcc-map-embed { display: flex; flex-direction: column; gap: 10px; }
  .evcc-map-embed-controls { display: flex; flex-direction: column; gap: 10px; }
  .evcc-map-embed-controls:empty { display: none; }
  .map-mascot-bar { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .map-collapse-head { display: flex; align-items: center; gap: 8px; width: 100%; cursor: pointer; background: transparent; border: none; padding: 6px 4px; color: var(--evcc-text-muted, rgba(240,242,245,0.48)); font: 600 0.72rem/1.4 sans-serif; text-transform: uppercase; letter-spacing: 0.05em; }
  .map-collapse-chev { margin-inline-start: auto; transition: transform 150ms ease; }
  .map-collapse:not(.is-collapsed) .map-collapse-chev { transform: rotate(180deg); }
  .map-collapse .evcc-map-layers-title { display: none; }
`,eo=class extends HTMLElement{constructor(){super(),this.attachShadow({mode:"open"}),Gn(this),this._hass=null,this._config=null,this._view=Ee.ROOMS,this._renderScheduled=!1,this._layersCollapsed=!0,this._mapDragOccurred=!1,this._mapVariantDeleteArmTimer=null,this._furnishedGestureActive=!1,this._renderDataMapId=null,this._vaRenderFetching=!1,this._vaImageCache=new Map,this._scrimCache=null}set config(o){this._config=o,this._state?this._state.sync(this._hass,o):this._initStack(),this._scheduleRender()}set hass(o){this._hass=o,Fa(()=>this._render()),this._state?(this._state.sync(o,this._config),this._actions?.sync?.(o,this._state)):this._config&&this._initStack(),this._scheduleRender(),this._scheduleLiveMapRefresh(),this._scheduleLivePosePoll()}setSnapshot(o){o&&this._state?.setDashboardSnapshot&&(this._state.setDashboardSnapshot(o),this._scheduleRender(),this._scheduleLiveMapRefresh(),this._scheduleLivePosePoll())}_companionEnabled(){return Un(this._config,"show_companion")}_initStack(){if(this._state||!this._config)return;this._state=new Me(this._hass,this._config),this._state._mapCtx="card",this._renderers=new ot(this),this._actions=new Ke(this._hass,this._state,this),this._bindings=new Ot(this),this._state.isMapViewActive=()=>!0,this._state.useVaRender=()=>!0,this._state.setUseVaRender=()=>{};let o=this._state.mapAnimalEnabled.bind(this._state);this._state.mapAnimalEnabled=()=>this._companionEnabled()&&o()}_scheduleRender(){this._furnishedGestureActive||this._renderScheduled||(this._renderScheduled=!0,Promise.resolve().then(()=>{this._renderScheduled=!1,this._render()}))}setView(){}showToast(o,e={}){if(!this._state?.pushToast)return null;let t=this._state.pushToast(o,e);this._scheduleRender();let r=Number.isFinite(e?.ttl)?Math.max(1e3,e.ttl):3500;return setTimeout(()=>this._scheduleRender(),r+80),t}_scheduleLiveMapRefresh(){if(!(!!this._state?.isMapViewActive?.()&&!!this._state?.isLiveBackdropActive?.()&&!!this._state?.liveMapImageEntity?.()?.startsWith?.("camera."))){this._liveMapRefreshTimer&&(clearInterval(this._liveMapRefreshTimer),this._liveMapRefreshTimer=null);return}this._liveMapRefreshTimer||(this._liveMapRefreshTimer=setInterval(()=>{if(!this._state?.isMapViewActive?.()||!this._state?.isLiveBackdropActive?.()){clearInterval(this._liveMapRefreshTimer),this._liveMapRefreshTimer=null;return}document.hidden||(this._state.bumpLiveMapTick?.(),this._scheduleRender())},2e3))}_scheduleLivePosePoll(){if(!(!this._livePoseUnsupported&&!!this._state?.isMapViewActive?.()&&!!this._state?.overlaysAligned?.()&&!!this._state?.mapStateSource?.()?.present)){this._livePosePollTimer&&(clearInterval(this._livePosePollTimer),this._livePosePollTimer=null);return}if(this._livePosePollTimer)return;let t=async()=>{if(this._livePoseUnsupported||!this._state?.isMapViewActive?.()||!this._state?.overlaysAligned?.()){clearInterval(this._livePosePollTimer),this._livePosePollTimer=null;return}if(!document.hidden)try{let r=await this._actions?.getMapLivePose?.();if(r==null)return;if(r.present===!1&&r.reason==="not_configured"){this._livePoseUnsupported=!0,this._state?.setLivePose?.(null),clearInterval(this._livePosePollTimer),this._livePosePollTimer=null,this._scheduleRender();return}this._state?.setLivePose?.(r),this._scheduleRender()}catch{}};this._livePosePollTimer=setInterval(t,2e3),t()}connectedCallback(){this._loadUserMaterials(),this._loadAnimalSvg(),this._scheduleRender(),this._scheduleLiveMapRefresh(),this._scheduleLivePosePoll()}disconnectedCallback(){this._liveMapRefreshTimer&&(clearInterval(this._liveMapRefreshTimer),this._liveMapRefreshTimer=null),this._livePosePollTimer&&(clearInterval(this._livePosePollTimer),this._livePosePollTimer=null),this._state?.flushMapTransform?.(),this._bindings?._teardownMapResize?.()}_loadUserMaterials(){pi("eufy-vacuum-map").then(o=>{o&&o.length&&this._scheduleRender()})}_loadAnimalSvg(){hi||(hi=!0,import(Qc).then(()=>this._scheduleRender()).catch(()=>{}))}_render(){if(!this._hass||!this._config||!this._state||!this._renderers)return;let o=this._state,e=this._renderers,t={card:this,state:o,renderers:e,vacuumStatus:o.vacuumState?.()??"unknown"};try{let r=e.renderMapRoomView(t),n=o.isMapViewActive?.()&&this._companionEnabled()&&typeof e._renderMapAnimalControls=="function"?`<div class="map-mascot-bar">${e._renderMapAnimalControls(o)}</div>`:"",i=o.isMapViewActive?.()&&(o.canDrawZone?.()??!1)&&(o.zoneDrawMode?.()??!1)&&o.zoneDrawPurpose?.()!=="save"?e._renderZonePanel(o,o.zoneDrafts?.()??[],o.zoneCount?.()??0,o.zoneMax?.()??10):"",s=o.isMapViewActive?.()&&(o.overlaysAligned?.()??!1)&&typeof e._renderMapLayersPanel=="function"?e._renderMapLayersPanel(o):"",c=s?`
        <div class="map-collapse ${this._layersCollapsed?"is-collapsed":""}">
          <button class="map-collapse-head" id="map-layers-toggle" aria-expanded="${!this._layersCollapsed}">
            <span>${e.t("map.layers_title")}</span><span class="map-collapse-chev">\u25BE</span>
          </button>
          ${this._layersCollapsed?"":s}
        </div>`:"";this.shadowRoot.innerHTML=`<style>:host{display:block}${Ka}${Wn}${Jc}</style><div class="evcc-map-embed">${r}<div class="evcc-map-embed-controls">${n}${i}${c}</div></div>`,this._bindings._bindMap();let d=this.shadowRoot.getElementById("map-layers-toggle");d&&d.addEventListener("click",()=>{this._layersCollapsed=!this._layersCollapsed,this._scheduleRender()})}catch(r){console.error("[eufy-vacuum-map] render failed",r)}}};customElements.get("eufy-vacuum-map")||customElements.define("eufy-vacuum-map",eo);export{eo as EufyVacuumMap};
/*! Bundled license information:

dompurify/dist/purify.es.mjs:
  (*! @license DOMPurify 3.4.11 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.4.11/LICENSE *)
*/
