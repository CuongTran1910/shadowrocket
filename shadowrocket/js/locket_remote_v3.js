/**
 * locket_remote_v3.js
 * Patch TRỰC TIẾP cấu hình Remote Config thật của Locket (không dùng config cứng cũ).
 * - Không thay thế danh sách filter => tab AI / Photobooth / Caption của bản Locket mới vẫn còn
 * - Bật Gold, video 60s có tiếng, caption VIP, filter AI, bỏ paywall
 * - Tự thích nghi khi Locket đổi tên khoá (quét theo mẫu)
 */

(function () {
    var body = $response && $response.body;
    if (!body) return $done({});

    var obj;
    try { obj = JSON.parse(body); } catch (e) { return $done({}); }
    if (!obj || typeof obj !== "object") return $done({});

    var entries = obj.entries;
    if (!entries || typeof entries !== "object") return $done({});

    // ---- đọc / ghi entry, hỗ trợ cả dạng chuỗi và dạng {value: "..."} ----
    function getVal(k) {
        var v = entries[k];
        if (v && typeof v === "object") return v.value;
        return v;
    }
    function setVal(k, v) {
        var cur = entries[k];
        if (cur && typeof cur === "object" && !Array.isArray(cur)) {
            cur.value = String(v);
        } else {
            entries[k] = String(v);
        }
    }

    var TRUTHY = { "true": 1, "1": 1, "yes": 1, "on": 1, "enabled": 1 };

    // ---- 1. feature_gates: mở hết ----
    var fgRaw = getVal("feature_gates");
    if (fgRaw) {
        try {
            var fg = JSON.parse(fgRaw);
            for (var k in fg) {
                if (typeof fg[k] === "string") fg[k] = "enabled";
                else if (typeof fg[k] === "boolean") fg[k] = true;
            }
            setVal("feature_gates", JSON.stringify(fg));
        } catch (e) {}
    }

    // ---- 2. quét toàn bộ khoá, sửa theo mẫu ----
    var videoRe = /(duration|max_seconds|_sec$|seconds$|max_size|size_mb|size_bytes)/i;
    var videoScope = /(video|camera_roll|camera|trim|record|moment|gold)/i;
    var enableRe = /^(ai_|camera_ai|generative|likeness|face_filter|avatar|styled?|gold_|locket_gold)/i;
    var enableSuffix = /(_enabled|_enable|_free|_unlocked|_allowed|_available)$/i;
    var disableRe = /(upsell|paywall|requires_gold|gold_only|is_locked|_locked|show_paywall|subscription_required|force_paywall)/i;
    var aiQuotaRe = /(ai_quota|ai_camera_free_limit|ai_free_generations|ai_credits)/i;

    for (var key in entries) {
        if (!Object.prototype.hasOwnProperty.call(entries, key)) continue;
        var val = getVal(key);
        if (val === undefined || val === null) continue;
        var s = String(val);

        // giới hạn thời lượng video -> 60
        if (videoRe.test(key) && videoScope.test(key) && /^-?\d+(\.\d+)?$/.test(s)) {
            if (key.indexOf("size") === -1 && parseFloat(s) < 60) setVal(key, s.indexOf(".") > -1 ? "60.0" : "60");
            continue;
        }

        // quota AI -> rất lớn
        if (aiQuotaRe.test(key) && /^-?\d+$/.test(s)) {
            setVal(key, "999999");
            continue;
        }

        // bật các cờ AI / filter / gold
        if (enableRe.test(key) && (enableSuffix.test(key) || /^(ai_|camera_ai|generative_ai|likeness)/i.test(key))) {
            if (s === "false" || s === "0") setVal(key, "true");
            continue;
        }

        // tắt upsell / paywall / khoá
        if (disableRe.test(key) && (s === "true" || s === "1")) {
            setVal(key, "false");
            continue;
        }
    }

    // ---- 3. các khoá then chốt (ghi đè chắc chắn) ----
    var FORCE_TRUE = [
        "gold_enabled", "locket_gold_enabled", "gold_badge_profile_menu", "gold_badge_in_profile_menu",
        "gold_since_badge", "gold_custom_app_icons", "gold_custom_app_icons_profile_menu",
        "gold_camera_themes", "gold_camera_themes_profile_menu", "gold_moments_enabled",
        "ai_enabled", "ai_camera", "ai_camera_enabled", "ai_camera_free",
        "ai_filters_enabled", "ai_filters_free", "ai_stickers_enabled",
        "generative_ai_enabled", "ai_moment_generation_enabled", "ai_moments_enabled",
        "camera_filter_enabled", "camera_filters_enabled", "camera_filter_sheet_enabled",
        "camera_filter_picker_enabled", "camera_filter_viewer_enabled", "camera_filter_sheet",
        "camera_roll_enabled", "camera_roll_video_enabled", "camera_roll_video_upload_enabled",
        "camera_roll_video_sound_enabled", "camera_roll_preview_enabled",
        "longer_video_enabled", "longer_videos_enabled", "video_enabled", "video_sound_enabled",
        "microphone_enabled", "camera_microphone_enabled", "audio_enabled", "sound_enabled",
        "captions_enabled", "long_captions", "overlay_navigator_enabled",
        "music_caption_enabled", "link_caption_link_enabled",
        "holiday_filters_enabled", "holiday_filters_unlocked", "holiday_filter_unlocked",
        "activity_bar_enabled", "android_gold_subscription_override"
    ];
    for (var i = 0; i < FORCE_TRUE.length; i++) {
        if (entries[FORCE_TRUE[i]] !== undefined) setVal(FORCE_TRUE[i], "true");
    }

    var FORCE_FALSE = [
        "require_gold_for_ai_filters", "ai_filter_upsell", "ai_paywall_enabled",
        "camera_filter_upsell", "camera_filters_upsell", "holiday_filters_upsell",
        "history_gold_upsell_slot_config", "android_subscribe_gold_button_enabled",
        "ai_viewing_requires_gold", "reset_non_gold_app_icon_enabled"
    ];
    for (var j = 0; j < FORCE_FALSE.length; j++) {
        if (entries[FORCE_FALSE[j]] !== undefined) setVal(FORCE_FALSE[j], "false");
    }

    // ---- 4. cache: ép app nhận cấu hình mới ----
    setVal("cache_ttl_seconds", "0");
    setVal("client_cache_ttl_sec", "0");
    setVal("camera_filter_fetch_cache_max_age_seconds", "0");
    obj.state = "UPDATE";
    obj.templateVersion = String(Date.now());

    return $done({ body: JSON.stringify(obj) });
})();
