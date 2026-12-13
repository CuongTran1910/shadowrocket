(function () {
    try {
        if (typeof $response !== "undefined") {
            console.log(
                "[Photobooth] Status: " +
                $response.status
            );

            if ($response.body) {
                try {
                    const body = JSON.parse($response.body);

                    console.log(
                        "[Photobooth] Response keys: " +
                        Object.keys(body).join(", ")
                    );
                } catch (e) {
                    console.log(
                        "[Photobooth] Response is not JSON"
                    );
                }
            }
        }
    } catch (e) {
        console.log("[Photobooth] Debug error");
    }

    $done({});
})();
