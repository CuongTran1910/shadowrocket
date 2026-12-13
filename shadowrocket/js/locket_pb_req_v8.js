// ========= Locket Photobooth 4-Shot Engine & AI Filter Modifier (v11) ========= //
(function () {
    const VERCEL_API_URL = "https://shadowrocket-yk7s.vercel.app/";
    const OUTPUT_FIT = "square";
    const SESSION_TTL_MS = 5 * 60 * 1000;
    const SESSION_KEY = "locket_pb_v8_session";
    const PENDING_KEY = "locket_pb_v8_pending";

    const STICKER_ID_MAP = {
        "stk_rose_flower": "rose_flower", "rose_flower": "rose_flower",
        "stk_shrek_ogre": "shrek_ogre", "shrek_ogre": "shrek_ogre",
        "stk_superhero_cape": "superhero_cape", "superhero_cape": "superhero_cape",
        "stk_spooky_ghost": "spooky_ghost", "spooky_ghost": "spooky_ghost",
        "stk_pirate_hat": "pirate_hat", "pirate_hat": "pirate_hat",
        "stk_volcano_lava": "volcano_lava", "volcano_lava": "volcano_lava",
        "stk_rain_storm": "rain_storm", "rain_storm": "rain_storm",
        "stk_fortnite_llama": "fortnite_llama", "fortnite_llama": "fortnite_llama",
        "stk_watercolor_art": "watercolor_art", "watercolor_art": "watercolor_art",
        "stk_golden_hour": "golden_hour", "golden_hour": "golden_hour",
        "stk_jungle_leaf": "jungle_leaf", "jungle_leaf": "jungle_leaf",
        "stk_cute_zombie": "cute_zombie", "cute_zombie": "cute_zombie",
        "stk_fireworks": "fireworks", "fireworks": "fireworks",
        "stk_new_year_2026": "new_year_2026", "new_year_2026": "new_year_2026",
        "stk_harry_potter": "harry_potter", "harry_potter": "harry_potter",
        "stk_minecraft": "minecraft", "minecraft": "minecraft",
        "stk_fire_flame": "fire_flame", "fire_flame": "fire_flame",
        "stk_giant_spider": "giant_spider", "giant_spider": "giant_spider",
        "stk_ocean_underwater": "ocean_underwater", "ocean_underwater": "ocean_underwater",
        "stk_ufo_alien": "ufo_alien", "ufo_alien": "ufo_alien",
        "stk_dio_disco": "disco_lights", "disco": "disco_lights",
        "stk_dio_pm2": "locket", "stk_dio_cash": "cash_money", "cash": "cash_money",
        "stk_dio_wedding": "wedding", "wedding": "wedding",
        "stk_dio_cowboy": "cowboy_cowgirl", "cowboy": "cowboy_cowgirl",
        "stk_dio_looksmaxing": "looks_maxxing", "looksmaxing": "looks_maxxing",
        "stk_dio_orange_wig": "okay_wig", "orange_wig": "okay_wig",
        "stk_dio_bleached_hair": "blonde_bleached", "bleached_hair": "blonde_bleached",
        "stk_dio_bob": "bob_cut", "bob": "bob_cut",
        "stk_dio_bearded": "beard", "bearded": "beard", "stk_dio_bearded_holiday": "bearded",
        "stk_dio_sweat_hearts": "sweet_hearts", "sweat_hearts": "sweet_hearts",
        "stk_dio_elf": "elf_cutout", "elf": "elf_cutout",
        "stk_dio_santa": "santa_cutout", "santa": "santa_cutout",
        "stk_dio_easter_bunny": "easter_bunney_cutout", "easter_bunny": "easter_bunney_cutout",
        "stk_dio_easter_chick": "easter_chick_cutout", "easter_chick": "easter_chick_cutout",
        "stk_dio_toothless": "toothless", "toothless": "toothless",
        "stk_dio_bye_brows": "bye_brows", "bye_brows": "bye_brows",
        "stk_dio_bowling_ball": "bowling_ball", "bowling_ball": "bowling_ball",
        "stk_dio_buns": "buns", "buns": "buns",
        "stk_dio_tatted": "tatted", "tatted": "tatted",
        "stk_dio_mohawk": "mohawk", "mohawk": "mohawk",
        "stk_dio_braces": "braces", "braces": "braces",
        "stk_dio_slimed": "slimed", "slimed": "slimed",
        "stk_dio_princess": "princess", "princess": "princess",
        "stk_dio_happy_birthday": "happy_birthday", "happy_birthday": "happy_birthday",
        "stk_dio_cutesy": "cutesy", "cutesy": "cutesy",
        "stk_dio_sticker_face": "sticker_face", "sticker_face": "sticker_face",
        "stk_dio_flower_crown": "flower_crown", "flower_crown": "flower_crown",
        "stk_dio_love_bug": "love_bug", "love_bug": "love_bug",
        "stk_dio_giraffe": "giraffe", "giraffe": "giraffe",
        "stk_dio_clown": "clown", "clown": "clown",
        "stk_dio_leprechaun": "leprechaun", "leprechaun": "leprechaun",
        "stk_dio_lucky_face": "lucky_face", "lucky_face": "lucky_face",
        "stk_dio_frosty": "frosty", "frosty": "frosty",
        "stk_dio_influencer": "influencer", "influencer": "influencer"
    };

    // 10 khung Photobooth 4 o
    const PHOTOBOOTH_4CUT_KEYS = {
        "frame_berry_days": "frame_berry_days",
        "pb_strawberry": "frame_berry_days",
        "frame_happy_snap": "frame_happy_snap",
        "pb_vintage": "frame_happy_snap",
        "frame_sky_diary": "frame_sky_diary",
        "pb_galaxy": "frame_sky_diary",
        "photobooth_4cut": "photobooth_4cut",
        "photobooth": "photobooth_4cut",
        "photobooth_cute": "photobooth_cute",
        "pb_holo_4cut": "pb_holo_4cut",
        "pb_scrapbook_ripped_4cut": "pb_scrapbook_ripped_4cut",
        "pb_ripped_paper_4cut": "pb_ripped_paper_4cut",
        "pb_denim_ripped_2x2": "pb_denim_ripped_2x2",
        "frame_classic_pb": "frame_classic_pb",
        "photoboot": "frame_classic_pb"
    };

    // 17 khung anh don
    const SINGLE_FRAME_KEYS = {
        "pb_single_denim_ripped": "pb_single_denim_ripped",
        "pb_single_film_nostalgia": "pb_single_film_nostalgia",
        "pb_single_y2k_silver_holo": "pb_single_y2k_silver_holo",
        "cmt_locket": "cmt_locket",
        "sticker_b_nh_lu_n_minh_tu": "sticker_b_nh_lu_n_minh_tu",
        "khung_anh_o_kitty_v_sao": "khung_anh_o_kitty_v_sao",
        "khung_hello_kitty_h_ng_pastel": "khung_hello_kitty_h_ng_pastel",
        "khung_hello_kitty_pastel_ng_t_ng_o": "khung_hello_kitty_pastel_ng_t_ng_o",
        "khung_kh_ng_gian_xanh_pastel": "khung_kh_ng_gian_xanh_pastel",
        "khung_nh_hoa_pastel_vi_n_xanh_m_nh": "khung_nh_hoa_pastel_vi_n_xanh_m_nh",
        "khung_nh_n_pastel_vi_n_ren": "khung_nh_n_pastel_vi_n_ren",
        "khung_nh_pastel_vi_n_s_h_i_c_u": "khung_nh_pastel_vi_n_s_h_i_c_u",
        "khung_nh_shin_chan_vi_n_m_nh": "khung_nh_shin_chan_vi_n_m_nh",
        "khung_nh_vu_ng_m_ng_nh_n_b_c": "khung_nh_vu_ng_m_ng_nh_n_b_c",
        "khung_vu_ng_ng_i_sao_h_ng_pastel": "khung_vu_ng_ng_i_sao_h_ng_pastel",
        "khung_xanh_v_tay_sao_v_ng": "khung_xanh_v_tay_sao_v_ng",
        "sinh_nh_t_hello_kitty_ho_i_c": "sinh_nh_t_hello_kitty_ho_i_c"
    };

    function storeRead(key) {
        try {
            if (typeof $persistentStore !== "undefined") return $persistentStore.read(key) || "";
            if (typeof $prefs !== "undefined") return $prefs.valueForKey(key) || "";
        } catch (e) {}
        return "";
    }

    function storeWrite(key, val) {
        try {
            if (typeof $persistentStore !== "undefined") $persistentStore.write(String(val), key);
            else if (typeof $prefs !== "undefined") $prefs.setValueForKey(String(val), key);
        } catch (e) {}
    }

    function extractPhotoUrl(reqBody, rawStr) {
        let t = (reqBody && reqBody.data && typeof reqBody.data === "object") ? reqBody.data : {};
        let photoUrl = t.image_url || t.imageUrl || t.input_url || t.inputUrl || t.photo_url || t.photoUrl ||
                       t.url || t.download_url || t.downloadUrl ||
                       (reqBody && (reqBody.image_url || reqBody.imageUrl || reqBody.input_url || reqBody.inputUrl ||
                       reqBody.photo_url || reqBody.photoUrl || reqBody.url || reqBody.download_url || reqBody.downloadUrl)) || "";
        if (!photoUrl && rawStr && typeof rawStr === "string") {
            let m = rawStr.match(/https?:\/\/firebasestorage\.googleapis\.com[^"'\s\\]+/i) ||
                    rawStr.match(/https?:\/\/[^"'\s\\]+\.(jpg|jpeg|png|webp)[^"'\s\\]*/i);
            if (m) photoUrl = m[0].replace(/\\u0026/g, "&").replace(/\\/g, "");
        }
        return photoUrl;
    }

    function extractFilterId(reqBody, rawStr) {
        let t = (reqBody && reqBody.data && typeof reqBody.data === "object") ? reqBody.data : {};
        let candidates = [
            t.filter_id, t.filterId, t.filter_uid, t.filterUid, t.filter, t.uid, t.id, t.prompt,
            reqBody.filter_id, reqBody.filterId, reqBody.filter_uid, reqBody.filterUid, reqBody.filter, reqBody.uid, reqBody.id, reqBody.prompt
        ];
        for (let i = 0; i < candidates.length; i++) {
            if (candidates[i] && typeof candidates[i] === "string") {
                let c = candidates[i].trim();
                let cl = c.toLowerCase();
                if (PHOTOBOOTH_4CUT_KEYS[cl] || SINGLE_FRAME_KEYS[cl] || STICKER_ID_MAP[cl]) return c;
            }
        }
        if (rawStr && typeof rawStr === "string") {
            let lowerRaw = rawStr.toLowerCase();
            let allKeys = Object.keys(PHOTOBOOTH_4CUT_KEYS).concat(Object.keys(SINGLE_FRAME_KEYS));
            for (let j = 0; j < allKeys.length; j++) {
                if (lowerRaw.indexOf(allKeys[j]) !== -1) return allKeys[j];
            }
        }
        for (let i = 0; i < candidates.length; i++) {
            if (candidates[i] && typeof candidates[i] === "string" && candidates[i].trim()) return candidates[i].trim();
        }
        return "";
    }

    function buildSuccessPayload(outputUrl) {
        const urlFields = {
            image_url: outputUrl,
            imageUrl: outputUrl,
            filtered_image_url: outputUrl,
            filteredImageUrl: outputUrl,
            transformed_image_url: outputUrl,
            transformedImageUrl: outputUrl,
            output_url: outputUrl,
            outputUrl: outputUrl,
            generated_image_url: outputUrl,
            result_url: outputUrl,
            download_url: outputUrl,
            url: outputUrl
        };
        return {
            result: Object.assign({ status: 200, data: urlFields }, urlFields)
        };
    }

    function cleanRespHeaders(origHeaders) {
        let h = Object.assign({}, origHeaders || {});
        for (let k of Object.keys(h)) {
            let kl = k.toLowerCase();
            if (kl.startsWith(":") || ["content-encoding", "content-length", "transfer-encoding", "etag"].includes(kl)) {
                delete h[k];
            }
        }
        h["content-type"] = "application/json; charset=utf-8";
        return h;
    }

    // 1. CHIEU REQUEST
    if (typeof $response === "undefined") {
        try {
            if (!$request) return $done({});
            let rawStr = $request.body || "";
            let reqBody = {};
            if (rawStr) {
                try { reqBody = JSON.parse(rawStr); } catch (e) { reqBody = {}; }
            }

            let rawFid = extractFilterId(reqBody, rawStr);
            let fidLower = String(rawFid || "").toLowerCase();
            let photoUrl = extractPhotoUrl(reqBody, rawStr);

            let dbgBody = rawStr;
            try {
                let cp = JSON.parse(rawStr);
                if (cp && cp.data && cp.data.analytics) delete cp.data.analytics;
                dbgBody = JSON.stringify(cp);
            } catch (e) {}
            console.log("[PB_V11_REQ] fid=" + rawFid + " hasPhoto=" + (photoUrl ? "1" : "0") + " body=" + String(dbgBody).slice(0, 600));

            let headers = Object.assign({}, ($request && $request.headers) || {});
            for (let k of Object.keys(headers)) {
                let kl = k.toLowerCase();
                if (["if-none-match", "if-modified-since", "x-revenuecat-etag", "content-length"].includes(kl)) {
                    delete headers[k];
                }
            }

            // NHANH A: Photobooth 4 o
            if (PHOTOBOOTH_4CUT_KEYS[fidLower] && photoUrl) {
                let frameKey = PHOTOBOOTH_4CUT_KEYS[fidLower];
                let now = Date.now();
                let session = { fid: frameKey, photos: [], ts: now };
                try {
                    let saved = storeRead(SESSION_KEY);
                    if (saved) {
                        let parsed = JSON.parse(saved);
                        if (parsed && parsed.fid === frameKey && Array.isArray(parsed.photos) && (now - (parsed.ts || 0) < SESSION_TTL_MS)) {
                            session = parsed;
                        }
                    }
                } catch (e) {}

                if (session.photos.length === 0 || session.photos[session.photos.length - 1] !== photoUrl) {
                    session.photos.push(photoUrl);
                }
                session.ts = now;

                let targetUrl = "";
                if (session.photos.length < 4) {
                    storeWrite(SESSION_KEY, JSON.stringify(session));
                    targetUrl = VERCEL_API_URL +
                        "?mode=step&step=" + session.photos.length +
                        "&frame=" + encodeURIComponent(frameKey) +
                        "&p1=" + encodeURIComponent(photoUrl) + "&ext=.jpg";
                    console.log("[PB_V11_REQ] Shot " + session.photos.length + "/4 -> " + targetUrl);
                } else {
                    let p = session.photos.slice(0, 4);
                    storeWrite(SESSION_KEY, "");
                    targetUrl = VERCEL_API_URL +
                        "?mode=merge4&fit=" + encodeURIComponent(OUTPUT_FIT) +
                        "&frame=" + encodeURIComponent(frameKey) +
                        "&p1=" + encodeURIComponent(p[0]) +
                        "&p2=" + encodeURIComponent(p[1]) +
                        "&p3=" + encodeURIComponent(p[2]) +
                        "&p4=" + encodeURIComponent(p[3]) + "&ext=.jpg";
                    console.log("[PB_V11_REQ] Shot 4/4 MERGE -> " + targetUrl);
                }

                storeWrite(PENDING_KEY, JSON.stringify({ url: targetUrl, fid: frameKey, ts: now }));
                return $done({ headers: headers });
            }

            // NHANH B: Khung don
            if (SINGLE_FRAME_KEYS[fidLower] && photoUrl) {
                let frameKey = SINGLE_FRAME_KEYS[fidLower];
                let singleUrl = VERCEL_API_URL +
                    "?mode=single&fit=" + encodeURIComponent(OUTPUT_FIT) +
                    "&frame=" + encodeURIComponent(frameKey) +
                    "&p1=" + encodeURIComponent(photoUrl) + "&ext=.jpg";
                console.log("[PB_V11_REQ] Single Frame -> " + singleUrl);
                storeWrite(PENDING_KEY, JSON.stringify({ url: singleUrl, fid: frameKey, ts: Date.now() }));
                return $done({ headers: headers });
            }

            storeWrite(PENDING_KEY, "");

            // NHANH C: AI Sticker
            let mappedFid = STICKER_ID_MAP[fidLower];
            if (mappedFid) {
                let target = (reqBody.data && typeof reqBody.data === "object") ? reqBody.data : reqBody;
                if (target.filter_id !== undefined) target.filter_id = mappedFid;
                if (target.filterId !== undefined) target.filterId = mappedFid;
                if (reqBody.filter_id !== undefined) reqBody.filter_id = mappedFid;
                if (reqBody.filterId !== undefined) reqBody.filterId = mappedFid;
                target.filter_type = "normal";
                return $done({ headers: headers, body: JSON.stringify(reqBody) });
            }

            return $done({ headers: headers });
        } catch (e) {
            console.log("[PB_V11_REQ_ERR] " + e);
            return $done({});
        }
    }

    // 2. CHIEU RESPONSE: Rewrite HTTP 200 OK chuan HTTP/2 & ghi log phan hoi that
    try {
        let rawStatus = $response.status || $response.statusCode || 200;
        let rawRespBody = ($response && $response.body) ? String($response.body) : "";
        console.log("[PB_V11_RES] upstream_status=" + rawStatus + " upstream_body=" + rawRespBody.slice(0, 600));

        let pending = null;
        try {
            let savedP = storeRead(PENDING_KEY);
            if (savedP) {
                let parsedP = JSON.parse(savedP);
                if (parsedP && parsedP.url && (Date.now() - (parsedP.ts || 0) < 60 * 1000)) {
                    pending = parsedP;
                }
            }
        } catch (e) {}

        if (pending && pending.url) {
            storeWrite(PENDING_KEY, "");
            let payload = buildSuccessPayload(pending.url);
            let respHeaders = cleanRespHeaders($response.headers);
            console.log("[PB_V11_RES] Rewrote HTTP 200 OK -> " + pending.url);
            return $done({
                status: 200,
                headers: respHeaders,
                body: JSON.stringify(payload)
            });
        }
    } catch (e) {
        console.log("[PB_V11_RES_ERR] " + e);
    }

    return $done({});
})();
