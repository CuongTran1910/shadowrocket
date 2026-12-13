import io
import json
import os
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

# ==============================================================================
# Locket Photobooth & Frame Composer API (Python + Pillow for Vercel)
# Endpoints:
#   GET /api/pb                                           -> Health check
#   GET /api/pb?mode=step&step=1&frame=...&p1=...         -> Step 1..3 preview
#   GET /api/pb?mode=merge4&frame=...&p1=..&p2=..&p3=..&p4=.. -> 4-cut Photobooth
#   GET /api/pb?mode=single&frame=...&p1=...              -> Single frame overlay
# Optional param:
#   fit=square (mac dinh, 1200x1200 khong bi Locket cat tren/duoi)
#   fit=raw    (giu nguyen 1200x1650 goc cua file PNG)
# ==============================================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRAMES_DIR = os.path.join(BASE_DIR, "frames")
CDN_FALLBACK_BASE = "https://cdn.jsdelivr.net/gh/CuongTran1910/shadowrocket@main/shadowrocket/assets/frames/"

ALLOWED_HOSTS = (
    "firebasestorage.googleapis.com",
    "storage.googleapis.com",
    "locketcamera.com",
    "cdn.jsdelivr.net",
    "raw.githubusercontent.com",
    "i.ibb.co",
    "i.postimg.cc",
)

# 10 khung Photobooth 4 o (1200x1650) -> map ca uid, prompt lan ten file
PHOTOBOOTH_4CUT_MAP = {
    "frame_berry_days": "pb_strawberry.png",
    "pb_strawberry": "pb_strawberry.png",
    "frame_happy_snap": "pb_vintage.png",
    "pb_vintage": "pb_vintage.png",
    "frame_sky_diary": "pb_galaxy.png",
    "pb_galaxy": "pb_galaxy.png",
    "photobooth_4cut": "photobooth_4cut.png",
    "photobooth": "photobooth_4cut.png",
    "photobooth_cute": "photobooth_cute.png",
    "pb_holo_4cut": "pb_holo_4cut.png",
    "pb_scrapbook_ripped_4cut": "pb_scrapbook_ripped_4cut.png",
    "pb_ripped_paper_4cut": "pb_ripped_paper_4cut.png",
    "pb_denim_ripped_2x2": "pb_denim_ripped_2x2.png",
    "frame_classic_pb": "photoboot.png",
    "photoboot": "photoboot.png",
}

# 3 khung don phong cach Photobooth (1200x1650, o anh: 95,103,1011,1311)
PB_SINGLE_MAP = {
    "pb_single_denim_ripped": "pb_single_denim_ripped.png",
    "pb_single_film_nostalgia": "pb_single_film_nostalgia.png",
    "pb_single_y2k_silver_holo": "pb_single_y2k_silver_holo.png",
}

# 14 khung anh vien don (1200x1650, o anh: 48,48,1104,1560)
OVERLAY_SINGLE_MAP = {
    "cmt_locket": "cmt_locket.png",
    "sticker_b_nh_lu_n_minh_tu": "sticker_b_nh_lu_n_minh_tu.png",
    "khung_anh_o_kitty_v_sao": "khung_anh_o_kitty_v_sao.png",
    "khung_hello_kitty_h_ng_pastel": "khung_hello_kitty_h_ng_pastel.png",
    "khung_hello_kitty_pastel_ng_t_ng_o": "khung_hello_kitty_pastel_ng_t_ng_o.png",
    "khung_kh_ng_gian_xanh_pastel": "khung_kh_ng_gian_xanh_pastel.png",
    "khung_nh_hoa_pastel_vi_n_xanh_m_nh": "khung_nh_hoa_pastel_vi_n_xanh_m_nh.png",
    "khung_nh_n_pastel_vi_n_ren": "khung_nh_n_pastel_vi_n_ren.png",
    "khung_nh_pastel_vi_n_s_h_i_c_u": "khung_nh_pastel_vi_n_s_h_i_c_u.png",
    "khung_nh_shin_chan_vi_n_m_nh": "khung_nh_shin_chan_vi_n_m_nh.png",
    "khung_nh_vu_ng_m_ng_nh_n_b_c": "khung_nh_vu_ng_m_ng_nh_n_b_c.png",
    "khung_vu_ng_ng_i_sao_h_ng_pastel": "khung_vu_ng_ng_i_sao_h_ng_pastel.png",
    "khung_xanh_v_tay_sao_v_ng": "khung_xanh_v_tay_sao_v_ng.png",
    "sinh_nh_t_hello_kitty_ho_i_c": "sinh_nh_t_hello_kitty_ho_i_c.png",
}

# Toa do 4 o trong suot da do chinh xac tren 10 file PNG 1200x1650 (pad +4px tranh khe ho)
SLOTS_4CUT = [
    (102, 102, 484, 663),  # Tren - Trai
    (615, 102, 484, 663),  # Tren - Phai
    (102, 794, 484, 663),  # Duoi - Trai
    (615, 794, 484, 663),  # Duoi - Phai
]
SLOT_PB_SINGLE = (91, 99, 1019, 1319)
SLOT_OVERLAY = (40, 40, 1120, 1576)

_FRAME_CACHE = {}


def is_allowed_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(url)
        if parsed.scheme not in ("http", "https"):
            return False
        host = (parsed.hostname or "").lower()
        return any(host == h or host.endswith("." + h) for h in ALLOWED_HOSTS)
    except Exception:
        return False


def download_image(url: str, timeout: int = 12) -> Image.Image:
    if not is_allowed_url(url):
        raise ValueError(f"Host khong hop le: {url}")
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Locket/2.77.1 (iPhone; iOS 16.7.16; Scale/3.00)",
            "Accept": "image/*,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read()
    img = Image.open(io.BytesIO(data))
    img = ImageOps.exif_transpose(img)
    return img.convert("RGBA")


def resolve_frame(frame_key: str):
    key = (frame_key or "").strip().lower().replace(".png", "")
    if key in PHOTOBOOTH_4CUT_MAP:
        return PHOTOBOOTH_4CUT_MAP[key], "4cut"
    if key in PB_SINGLE_MAP:
        return PB_SINGLE_MAP[key], "pb_single"
    if key in OVERLAY_SINGLE_MAP:
        return OVERLAY_SINGLE_MAP[key], "overlay"
    return "pb_strawberry.png", "4cut"


def load_frame_png(filename: str) -> Image.Image:
    if filename in _FRAME_CACHE:
        return _FRAME_CACHE[filename].copy()
    local_path = os.path.join(FRAMES_DIR, filename)
    if os.path.exists(local_path):
        im = Image.open(local_path).convert("RGBA")
    else:
        im = download_image(CDN_FALLBACK_BASE + filename, timeout=10)
    _FRAME_CACHE[filename] = im
    return im.copy()


def load_font(size: int):
    font_candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    for path in font_candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def fit_to_square_canvas(card_rgba: Image.Image, backdrop_src: Image.Image, size: int = 1200) -> Image.Image:
    """Dat khung 1200x1650 vao giua khung vuong 1200x1200 voi nen mo sang trong de Locket 1:1 khong cat dau/duoi."""
    bg = ImageOps.fit(backdrop_src.convert("RGB"), (size, size), method=Image.Resampling.BILINEAR)
    bg = bg.filter(ImageFilter.GaussianBlur(radius=34))
    dark_overlay = Image.new("RGBA", (size, size), (12, 12, 16, 130))
    canvas = Image.alpha_composite(bg.convert("RGBA"), dark_overlay)

    # Cat le trong suot xung quanh card neu co de anh to va dep hon
    bbox = card_rgba.getbbox()
    cropped = card_rgba.crop(bbox) if bbox else card_rgba

    pad = 24
    max_w = size - pad * 2
    max_h = size - pad * 2
    scale = min(max_w / cropped.width, max_h / cropped.height)
    new_w = max(1, int(cropped.width * scale))
    new_h = max(1, int(cropped.height * scale))
    resized = cropped.resize((new_w, new_h), Image.Resampling.LANCZOS)

    x = (size - new_w) // 2
    y = (size - new_h) // 2
    canvas.alpha_composite(resized, (x, y))
    return canvas.convert("RGB")


def render_step_preview(photo_img: Image.Image, step: int) -> bytes:
    """Tra ve anh vua chup + badge tien do chup 1/4, 2/4, 3/4."""
    step = max(1, min(3, int(step)))
    size = 1080
    canvas = ImageOps.fit(photo_img.convert("RGB"), (size, size), method=Image.Resampling.LANCZOS).convert("RGBA")
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Khung thong bao o phan duoi anh
    box_x1, box_y1, box_x2, box_y2 = 90, 815, size - 90, 1020
    draw.rounded_rectangle([box_x1, box_y1, box_x2, box_y2], radius=36, fill=(18, 18, 24, 210), outline=(255, 255, 255, 90), width=3)

    # 4 cham tien do o giua
    dot_r = 12
    dot_gap = 46
    start_x = (size - (3 * dot_gap)) // 2
    dot_y = box_y1 + 42
    for i in range(4):
        cx = start_x + i * dot_gap
        fill_c = (255, 209, 64, 255) if i < step else (255, 255, 255, 75)
        draw.ellipse([cx - dot_r, dot_y - dot_r, cx + dot_r, dot_y + dot_r], fill=fill_c)

    title_font = load_font(44)
    sub_font = load_font(30)
    title_text = f"DA NHAN ANH {step}/4"
    sub_text = "Bam dau [X] de chup anh cuoi!" if step == 3 else "Bam dau [X] de chup anh tiep theo"

    tb = draw.textbbox((0, 0), title_text, font=title_font)
    tw = tb[2] - tb[0]
    draw.text(((size - tw) // 2, box_y1 + 72), title_text, font=title_font, fill=(255, 255, 255, 255))

    sb = draw.textbbox((0, 0), sub_text, font=sub_font)
    sw = sb[2] - sb[0]
    draw.text(((size - sw) // 2, box_y1 + 138), sub_text, font=sub_font, fill=(235, 235, 245, 235))

    out = Image.alpha_composite(canvas, overlay).convert("RGB")
    buf = io.BytesIO()
    out.save(buf, format="JPEG", quality=88, optimize=True)
    return buf.getvalue()


def render_merge4(frame_key: str, photo_imgs: list, fit_mode: str = "square") -> bytes:
    """Ghep 4 anh vao 4 o trong suot cua file khung PNG Photobooth."""
    filename, _ = resolve_frame(frame_key)
    frame_png = load_frame_png(filename)
    fw, fh = frame_png.size

    # Dam bao du 4 anh
    while len(photo_imgs) < 4:
        photo_imgs.append(photo_imgs[-1])

    # Nen trong suot 1200x1650, dat 4 anh vao dung 4 o roi dat khung PNG len tren
    card = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
    for idx, (x, y, w, h) in enumerate(SLOTS_4CUT):
        fitted = ImageOps.fit(photo_imgs[idx], (w, h), method=Image.Resampling.LANCZOS)
        card.paste(fitted, (x, y))

    # Dat khung PNG len tren cung (alpha_composite giu tron vien & sticker trang tri)
    card = Image.alpha_composite(card, frame_png)

    if fit_mode == "raw":
        bg = Image.new("RGBA", (fw, fh), (20, 20, 24, 255))
        final_img = Image.alpha_composite(bg, card).convert("RGB")
    else:
        final_img = fit_to_square_canvas(card, photo_imgs[0], size=1200)

    buf = io.BytesIO()
    final_img.save(buf, format="JPEG", quality=90, optimize=True)
    return buf.getvalue()


def render_single(frame_key: str, photo_img: Image.Image, fit_mode: str = "square") -> bytes:
    """Ghep 1 anh vao khung don (pb_single_* hoac khung_*)."""
    filename, kind = resolve_frame(frame_key)
    frame_png = load_frame_png(filename)
    fw, fh = frame_png.size

    card = Image.new("RGBA", (fw, fh), (0, 0, 0, 0))
    x, y, w, h = SLOT_PB_SINGLE if kind == "pb_single" else SLOT_OVERLAY
    fitted = ImageOps.fit(photo_img, (w, h), method=Image.Resampling.LANCZOS)
    card.paste(fitted, (x, y))
    card = Image.alpha_composite(card, frame_png)

    if fit_mode == "raw":
        bg = Image.new("RGBA", (fw, fh), (20, 20, 24, 255))
        final_img = Image.alpha_composite(bg, card).convert("RGB")
    else:
        final_img = fit_to_square_canvas(card, photo_img, size=1200)

    buf = io.BytesIO()
    final_img.save(buf, format="JPEG", quality=90, optimize=True)
    return buf.getvalue()


class handler(BaseHTTPRequestHandler):
    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_jpeg(self, data: bytes, cache_seconds: int = 86400):
        self.send_response(200)
        self.send_header("Content-Type", "image/jpeg")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", f"public, max-age={cache_seconds}, s-maxage={cache_seconds}")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        try:
            parsed = urllib.parse.urlparse(self.path)
            qs = urllib.parse.parse_qs(parsed.query)

            mode = (qs.get("mode", [""])[0] or "").lower()
            frame = qs.get("frame", ["frame_berry_days"])[0]
            fit_mode = (qs.get("fit", ["square"])[0] or "square").lower()

            if not mode:
                local_count = len([f for f in os.listdir(FRAMES_DIR) if f.endswith(".png")]) if os.path.isdir(FRAMES_DIR) else 0
                return self._send_json(200, {
                    "ok": True,
                    "service": "Locket Photobooth Python Composer",
                    "local_frames_loaded": local_count,
                    "modes": ["step", "merge4", "single"],
                })

            if mode == "step":
                p1 = qs.get("p1", [""])[0]
                step = int(qs.get("step", ["1"])[0])
                if not p1:
                    return self._send_json(400, {"error": "Thieu tham so p1"})
                img1 = download_image(p1)
                jpeg = render_step_preview(img1, step)
                return self._send_jpeg(jpeg, cache_seconds=300)

            if mode == "single":
                p1 = qs.get("p1", [""])[0]
                if not p1:
                    return self._send_json(400, {"error": "Thieu tham so p1"})
                img1 = download_image(p1)
                jpeg = render_single(frame, img1, fit_mode=fit_mode)
                return self._send_jpeg(jpeg, cache_seconds=86400)

            if mode == "merge4":
                urls = [qs.get(f"p{i}", [""])[0] for i in range(1, 5)]
                urls = [u for u in urls if u]
                if not urls:
                    return self._send_json(400, {"error": "Thieu tham so p1..p4"})
                with ThreadPoolExecutor(max_workers=4) as ex:
                    imgs = list(ex.map(download_image, urls))
                jpeg = render_merge4(frame, imgs, fit_mode=fit_mode)
                return self._send_jpeg(jpeg, cache_seconds=86400)

            return self._send_json(400, {"error": f"Mode khong hop le: {mode}"})
        except Exception as e:
            return self._send_json(500, {"error": str(e)})
