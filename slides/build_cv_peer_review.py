"""Build the redesigned "CV Peer review" slide as a 16:9 PowerPoint file.

Text content is identical to the original slide; only layout and styling changed.
Run:  python3 slides/build_cv_peer_review.py
"""

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

PURPLE = RGBColor(0x3B, 0x1E, 0x5F)
RED = RGBColor(0xE4, 0x00, 0x2B)
ORANGE = RGBColor(0xF0, 0x7D, 0x00)
TEXT = RGBColor(0x33, 0x33, 0x33)
MUTED = RGBColor(0x6B, 0x6B, 0x6B)
CARD_BG = RGBColor(0xF6, 0xF4, 0xF9)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
FONT = "Calibri"

SLIDE_W, SLIDE_H = Inches(13.333), Inches(7.5)

# (section title, [(text, is_question), ...])
SECTIONS = [
    ("PROFILE", [
        ("Mention AI skills/experience", False),
        ("Be proud of your seniority", False),
        ("Question: 3rd person or 1st person?", True),
    ]),
    ("COMPETENCES", [
        ("Question: does order matter?/Limited amount top 5/10? – Most important on top", True),
        ("Eddie suggestion: ability to change order/save order", True),
    ]),
    ("RESULTS", [
        ("Short and concise", False),
        ("How you delivered value to the project", False),
    ]),
    ("EXPERIENCE", [
        ("Add bench time tasks", False),
    ]),
    ("SPECIALIZATIONS / METHODOLOGIES", [
        ("You know more than you think, don’t be shy", False),
        ("Question: when basic or medior?", True),
    ]),
]


def add_text(slide, left, top, width, height, text, size, color, bold=False,
             italic=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(left, top, width, height)
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    f = run.font
    f.name, f.size, f.color.rgb, f.bold, f.italic = FONT, Pt(size), color, bold, italic
    return box


def add_rect(slide, left, top, width, height, fill, shape=MSO_SHAPE.RECTANGLE):
    shp = slide.shapes.add_shape(shape, left, top, width, height)
    shp.fill.solid()
    shp.fill.fore_color.rgb = fill
    shp.line.fill.background()
    _strip_theme_style(shp)
    return shp


def _strip_theme_style(shape):
    """Drop the theme style reference so shapes render flat (no theme shadow/outline)."""
    style = shape._element.find(qn("p:style"))
    if style is not None:
        shape._element.remove(style)


def add_gradient_bar(slide, left, top, width, height):
    bar = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left, top, width, height)
    bar.line.fill.background()
    _strip_theme_style(bar)
    bar.fill.gradient()
    bar.fill.gradient_angle = 0
    stops = bar.fill.gradient_stops
    stops[0].color.rgb, stops[0].position = RED, 0.0
    stops[1].color.rgb, stops[1].position = ORANGE, 1.0
    return bar


def add_bullet_run(paragraph, text, italic):
    """Add text to a paragraph, rendering the ordinal suffix in '3rd' as superscript."""
    marker = "3rd"
    if marker in text:
        before, after = text.split(marker, 1)
        parts = [(before + "3", False), ("rd", True), (after, False)]
    else:
        parts = [(text, False)]
    for chunk, superscript in parts:
        if not chunk:
            continue
        run = paragraph.add_run()
        run.text = chunk
        f = run.font
        f.name = FONT
        f.size = Pt(13)
        f.italic = italic
        f.color.rgb = MUTED if italic else TEXT
        if superscript:
            run.font._element.set("baseline", "30000")


def add_card(slide, left, top, width, title, items):
    pad = Inches(0.22)
    line_h = Inches(0.29)
    # Estimate wrapped lines so the card height fits its content.
    chars_per_line = int((width - 2 * pad - Inches(0.3)) / Inches(0.095))
    n_lines = sum(max(1, -(-len(t) // chars_per_line)) for t, _ in items)
    height = pad + Inches(0.40) + n_lines * line_h

    add_rect(slide, left, top, width, height, CARD_BG)
    add_rect(slide, left, top, Inches(0.07), height, RED)

    add_text(slide, left + pad + Inches(0.05), top + pad - Inches(0.04),
             width - 2 * pad, Inches(0.36), title, 14, PURPLE, bold=True)

    box = slide.shapes.add_textbox(left + pad + Inches(0.05), top + pad + Inches(0.36),
                                   width - 2 * pad - Inches(0.05), height - pad - Inches(0.36))
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    for i, (text, is_question) in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.space_after = Pt(4)
        pPr = p._p.get_or_add_pPr()
        pPr.set("marL", str(Inches(0.25)))
        pPr.set("indent", str(-Inches(0.25)))
        bu_clr = pPr.makeelement(qn("a:buClr"), {})
        srgb = bu_clr.makeelement(qn("a:srgbClr"), {"val": "E4002B"})
        bu_clr.append(srgb)
        pPr.append(bu_clr)
        bu_font = pPr.makeelement(qn("a:buFont"), {"typeface": "Arial"})
        pPr.append(bu_font)
        bu_char = pPr.makeelement(qn("a:buChar"), {"char": "•"})
        pPr.append(bu_char)
        add_bullet_run(p, text, is_question)
    return height


def build(out_path: Path):
    prs = Presentation()
    prs.slide_width, prs.slide_height = SLIDE_W, SLIDE_H
    slide = prs.slides.add_slide(prs.slide_layouts[6])

    margin = Inches(0.6)
    content_w = SLIDE_W - 2 * margin

    # Header
    add_text(slide, margin, Inches(0.45), content_w, Inches(0.7),
             "CV Peer review", 34, PURPLE, bold=True)
    add_text(slide, margin, Inches(1.12), content_w, Inches(0.4),
             "Danny, Jens Leslie, Ryan", 15, MUTED)
    add_rect(slide, margin, Inches(1.62), Inches(1.0), Inches(0.05), RED)

    # Two-column cards
    gap = Inches(0.35)
    col_w = (content_w - gap) / 2
    col_left = [margin, margin + col_w + gap]
    col_top = [Inches(1.95), Inches(1.95)]
    layout = [0, 0, 1, 1, 1]  # column index per section
    for (title, items), col in zip(SECTIONS, layout):
        h = add_card(slide, col_left[col], col_top[col], col_w, title, items)
        col_top[col] += h + Inches(0.2)

    # Closing note, full width under both columns
    note_top = max(col_top) + Inches(0.05)
    note_h = Inches(0.5)
    note = add_rect(slide, margin, note_top, content_w, note_h, PURPLE,
                    shape=MSO_SHAPE.ROUNDED_RECTANGLE)
    note.adjustments[0] = 0.18
    add_text(slide, margin, note_top, content_w, note_h,
             "*Check for spelling errors*", 13, WHITE, bold=True,
             align=PP_ALIGN.CENTER, anchor=MSO_ANCHOR.MIDDLE)

    # Footer
    footer_y = Inches(6.72)
    add_text(slide, margin, footer_y, Inches(0.4), Inches(0.3), "1", 10, MUTED)
    add_text(slide, margin + Inches(0.35), footer_y, Inches(0.2), Inches(0.3), "|", 10, MUTED)
    add_text(slide, margin, Inches(7.05), Inches(3), Inches(0.25),
             "C2 - Restricted use", 8, RED)

    # Wordmark: "sopra" + red square + "steria"
    wm_w = Inches(2.2)
    wm_left = SLIDE_W - margin - wm_w
    add_text(slide, wm_left, footer_y - Inches(0.05), Inches(0.95), Inches(0.4),
             "sopra", 18, TEXT, align=PP_ALIGN.RIGHT)
    sq = add_rect(slide, wm_left + Inches(1.0), footer_y + Inches(0.06),
                  Inches(0.2), Inches(0.2), RED, shape=MSO_SHAPE.DIAMOND)
    sq.rotation = 0
    add_text(slide, wm_left + Inches(1.25), footer_y - Inches(0.05), Inches(0.95), Inches(0.4),
             "steria", 18, TEXT)

    add_gradient_bar(slide, Emu(0), SLIDE_H - Inches(0.12), SLIDE_W, Inches(0.12))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    prs.save(out_path)
    print(f"Saved {out_path}")


if __name__ == "__main__":
    build(Path(__file__).with_name("cv_peer_review.pptx"))
