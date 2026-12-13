#!name=Locket VIP v8 (Photobooth PNG 4-Cut + 60s + AI Filter)
#!desc=v11: Dua locket_pb_res len truoc locket_api + rewrite tren http-response chuan HTTP/2.
#!category=CuongTran

[Rule]
AND,((DOMAIN,firebaseremoteconfig.googleapis.com),(PROTOCOL,UDP)),REJECT
AND,((DOMAIN,api.revenuecat.com),(PROTOCOL,UDP)),REJECT
AND,((DOMAIN,api.locketcamera.com),(PROTOCOL,UDP)),REJECT
AND,((DOMAIN-SUFFIX,locketcamera.com),(PROTOCOL,UDP)),REJECT
DOMAIN-SUFFIX,sentry.io,REJECT
DOMAIN-SUFFIX,ingest.sentry.io,REJECT

[Header Rewrite]
^https?:\/\/api\.revenuecat\.com\/.+\/(receipts|subscribers) header-del x-revenuecat-etag
^https?:\/\/api\.revenuecat\.com\/.+\/(receipts|subscribers) header-del X-RevenueCat-ETag
^https?:\/\/api\.revenuecat\.com\/.+\/(receipts|subscribers) header-del if-none-match
^https?:\/\/api\.revenuecat\.com\/.+\/(receipts|subscribers) header-del If-None-Match
^https?:\/\/firebaseremoteconfig\.googleapis\.com\/.+ header-del if-none-match
^https?:\/\/firebaseremoteconfig\.googleapis\.com\/.+ header-del If-None-Match
^https?:\/\/firebaseremoteconfig\.googleapis\.com\/.+ header-del if-modified-since
^https?:\/\/firebaseremoteconfig\.googleapis\.com\/.+ header-del If-Modified-Since
^https?:\/\/firebaseremoteconfig\.googleapis\.com\/.+ header-del x-goog-if-none-match
^https?:\/\/api\.locketcamera\.com\/.+ header-del if-none-match
^https?:\/\/api\.locketcamera\.com\/.+ header-del If-None-Match
^https?:\/\/api\.locketcamera\.com\/.+ header-del if-modified-since
^https?:\/\/api\.locketcamera\.com\/.+ header-del If-Modified-Since

[Script]
# --- 1. RevenueCat: Gold tron doi ---
revenuecat = type=http-response, pattern=^https:\/\/api\.revenuecat\.com\/.+\/(receipts$|subscribers(\/[^\/]+)?$), script-path=https://cdn.jsdelivr.net/gh/CuongTran1910/shadowrocket@main/shadowrocket/js/locket_revenuecat_response_v7.js?v=20261213_v8, requires-body=true, max-size=-1, timeout=60
deleteHeader_RC = type=http-request, pattern=^https:\/\/api\.revenuecat\.com\/.+\/(receipts|subscribers), script-path=https://cdn.jsdelivr.net/gh/CuongTran1910/shadowrocket@main/shadowrocket/js/locket_revenuecat_request_v7.js?v=20261213_v8, timeout=60

# --- 2. Remote Config: merge config goc + 9 nhom filter + ep duration 60s ---
deleteHeader_Firebase = type=http-request, pattern=^https?:\/\/firebaseremoteconfig\.googleapis\.com\/.+, script-path=https://cdn.jsdelivr.net/gh/CuongTran1910/shadowrocket@main/shadowrocket/js/locket_firebase_request_v7.js?v=20261213_v8, timeout=60
locket_rc = type=http-response, pattern=^https?:\/\/firebaseremoteconfig\.googleapis\.com\/.+, script-path=https://cdn.jsdelivr.net/gh/CuongTran1910/shadowrocket@main/shadowrocket/js/locket_remote_v7.js?v=20261213_v8, requires-body=true, max-size=-1, timeout=60

# --- 3. AI Filter / Photobooth 4-Cut PNG Composer (PHAI NAM TREN locket_api!) ---
locket_pb_req = type=http-request, pattern=^https?:\/\/[^\/]+\/generateFilteredImage.*, script-path=https://raw.githubusercontent.com/CuongTran1910/shadowrocket/main/shadowrocket/js/locket_pb_req_v8.js?v=20261213_v11, requires-body=true, max-size=-1, timeout=60, debug=1
locket_pb_res = type=http-response, pattern=^https?:\/\/[^\/]+\/generateFilteredImage.*, script-path=https://raw.githubusercontent.com/CuongTran1910/shadowrocket/main/shadowrocket/js/locket_pb_req_v8.js?v=20261213_v11, requires-body=true, max-size=-1, timeout=60, debug=1

# --- 4. Locket API: Gold badge + ep duration 60s ---
locket_api = type=http-response, pattern=^https?:\/\/api\.locketcamera\.com\/.+, script-path=https://cdn.jsdelivr.net/gh/CuongTran1910/shadowrocket@main/shadowrocket/js/locket_api_v7.js?v=20261213_v8, requires-body=true, max-size=-1, timeout=60

[Host]
firebaseremoteconfigrealtime.googleapis.com = 0.0.0.0

[MITM]
hostname = %APPEND% api.revenuecat.com, firebaseremoteconfig.googleapis.com, api.locketcamera.com, *.locketcamera.com, us-central1-locket-4252a.cloudfunctions.net, *.cloudfunctions.net
