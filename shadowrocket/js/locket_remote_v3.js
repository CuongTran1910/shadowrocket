/**
 * locket_remote_v4.js  (2026-12-12)
 * Patch Remote Config cua Locket theo kieu "chi sua, khong dung lai".
 * - Chi dong vao khoa dang true/false (boolean that) => khong lam vo JSON/config/sheet
 * - Khong doi templateVersion, khong xoa khoa nao
 * - Bat Gold / video 60s co tieng / caption VIP / AI filter / bo paywall
 */
(function () {
    var body = $response && $response.body;
    if (!body) return $done({});

    var obj;
    try { obj = JSON.parse(body); } catch (e) { return $done({}); }
    var entries = obj && obj.entries;
    if (!entries || typeof entries !== "object") return $done({});

    function isBoolLike(s) {
        return s === "true" || s === "false" || s === "1" || s === "0";
    }
    function getVal(k) {
        var v = entries[k];
        if (v && typeof v === "object" && !Array.isArray(v)) return v.value;
        return v;
    }
    function setVal(k, v) {
        var cur = entries[k];
        if (cur && typeof cur === "object" && !Array.isArray(cur)) cur.value = String(v);
        else entries[k] = String(v);
    }

    // Tuyet doi khong dung vao khoa chua cau truc (JSON / danh sach / sheet / layout)
    var STRUCT = /(sheet|json|_list$|^list_|_list_|sheet_|config|_map$|layout|payload|schema|theme_data|filter_list|filters$)/i;

    var ENABLE_NAME = /(gold|ai|camera|filter|video|caption|sound|audio|microphone|moment|photobooth|roll|trim|generative|likeness)/i;
    var ENABLE_SUFFIX = /(_enabled|_enable|_unlocked|_allowed|_available|_free|_on)$/i;
    var DISABLE_NAME = /(upsell|paywall|requires_gold|require_gold|gold_only|is_locked|_locked$|subscription_required|force_paywall|upsell_enabled)/i;
    var NUM_NAME = /(duration|max_seconds|maxsec|_sec$|seconds$)/i;
    var NUM_SKIP = /(cache|size|_ms$|interval|timeout|delay)/i;
    var NUM_SCOPE = /(video|camera|moment|roll|gold|trim|record)/i;

    for (var key in entries) {
        if (!Object.prototype.hasOwnProperty.call(entries, key)) continue;
        if (STRUCT.test(key)) continue;

        var val = getVal(key);
        if (val === undefined || val === null) continue;
        var s = String(val);

        // 1) gioi han thoi luong video: chi so nguyen/thuc, chi khoa thoi luong
        if (NUM_NAME.test(key) && NUM_SCOPE.test(key) && !NUM_SKIP.test(key) && /^-?\d+(\.\d+)?$/.test(s)) {
            var n = parseFloat(s);
            if (n > 0 && n < 60) setVal(key, s.indexOf(".") > -1 ? "60.0" : "60");
            continue;
        }

        // 2) chi xu ly khoa dang boolean that
        if (!isBoolLike(s)) continue;

        // 3) bo upsell / paywall / khoa
        if (DISABLE_NAME.test(key) && (s === "true" || s === "1")) {
            setVal(key, "false");
            continue;
        }

        // 4) bat co gold / ai / filter / video / caption / sound
        if (ENABLE_NAME.test(key) && ENABLE_SUFFIX.test(key) && (s === "false" || s === "0")) {
            setVal(key, "true");
            continue;
        }
    }

    // 5) feature_gates: chi doi "disabled" -> "enabled", khong dung khoa la
    var fgRaw = getVal("feature_gates");
    if (fgRaw && typeof fgRaw === "string") {
        try {
            var fg = JSON.parse(fgRaw);
            var changed = false;
            for (var fk in fg) {
                if (typeof fg[fk] === "string" && /^(disabled|locked|off|false|coming_soon)$/i.test(fg[fk])) {
                    fg[fk] = "enabled";
                    changed = true;
                } else if (fg[fk] === false) {
                    fg[fk] = true;
                    changed = true;
                }
            }
            if (changed) setVal("feature_gates", JSON.stringify(fg));
        } catch (e) {}
    }

    // 6) ep app lay lai config moi (chi cache, khong dong vao templateVersion)
    if (entries["camera_filter_fetch_cache_max_age_seconds"] !== undefined) setVal("camera_filter_fetch_cache_max_age_seconds", "0");
    if (entries["cache_ttl_seconds"] !== undefined && /^\d+$/.test(String(getVal("cache_ttl_seconds")))) setVal("cache_ttl_seconds", "0");
    obj.state = "UPDATE";

    return $done({ body: JSON.stringify(obj) });
})();
