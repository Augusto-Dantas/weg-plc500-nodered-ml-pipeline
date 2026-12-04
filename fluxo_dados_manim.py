from manim import *

config.background_color = "#0b1217"

BG = "#0b1217"
PANEL = "#18252c"
PANEL2 = "#1d2d34"
TEXT = "#d8ebe7"
MUTED = "#8fa9a2"
GREEN = "#4bd39a"
AMBER = "#f3c45d"
RED = "#e65d65"
BLUE = "#65b8e8"


class FluxoDadosIndustrial(Scene):
    def make_node(self, title, subtitle, color, center, width=2.75, height=1.35):
        box = RoundedRectangle(
            corner_radius=0.12, width=width, height=height,
            stroke_color=color, stroke_width=3, fill_color=PANEL, fill_opacity=1
        ).move_to(center)
        title_m = Text(title, font_size=25, color=TEXT, weight=BOLD).move_to(box.get_center() + UP * 0.22)
        sub_m = Text(subtitle, font_size=15, color=MUTED).move_to(box.get_center() + DOWN * 0.28)
        led = Dot(point=box.get_left() + RIGHT * 0.22, radius=0.055, color=color)
        return VGroup(box, title_m, sub_m, led)

    def make_link(self, a, b, label, color=GREEN):
        line = Arrow(a.get_right(), b.get_left(), buff=0.12, stroke_width=3,
                     max_tip_length_to_length_ratio=0.12, color=color)
        tag = Text(label, font_size=14, color=color).next_to(line, UP, buff=0.08)
        return VGroup(line, tag), line

    def packet(self, line, color=GREEN, run_time=0.8):
        p = Dot(color=color, radius=0.085)
        p.move_to(line.get_start())
        return p, MoveAlongPath(p, line.copy(), run_time=run_time, rate_func=linear)

    def construct(self):
        self.camera.background_color = BG

        title = Text("Fluxo de dados industrial", font_size=44, color=TEXT, weight=BOLD)
        subtitle = Text("WEG PLC500 + Modbus TCP/IP + Node-RED + ML", font_size=22, color=GREEN)
        title.to_edge(UP, buff=0.38)
        subtitle.next_to(title, DOWN, buff=0.12)
        self.play(FadeIn(title, shift=DOWN * 0.2), FadeIn(subtitle, shift=DOWN * 0.2), run_time=1.2)
        self.wait(0.5)

        # Six pipeline stages in a snake layout to keep the complete flow readable.
        plc = self.make_node("PLC500 / SIM", "DI/DO • ciclo 10 ms", GREEN, LEFT * 4.65 + UP * 0.65)
        modbus = self.make_node("Modbus TCP/IP", "FC01–FC06 • 500 ms", BLUE, LEFT * 1.75 + UP * 0.65)
        nodered = self.make_node("Node-RED", "janela analítica 60 s", AMBER, RIGHT * 1.15 + UP * 0.65)
        ml = self.make_node("FastAPI + ML", "anomalia / severidade", AMBER, RIGHT * 1.15 + DOWN * 2.25)
        db = self.make_node("PostgreSQL", "histórico e auditoria", BLUE, RIGHT * 4.25 + DOWN * 2.25)
        fuxa = self.make_node("FUXA / SCADA", "HMI clássica", GREEN, RIGHT * 4.25 + UP * 0.65)

        self.play(
            LaggedStart(FadeIn(plc, shift=RIGHT * 0.2), FadeIn(modbus, shift=RIGHT * 0.2),
                        FadeIn(nodered, shift=RIGHT * 0.2), FadeIn(ml, shift=DOWN * 0.2),
                        FadeIn(db, shift=LEFT * 0.2), FadeIn(fuxa, shift=LEFT * 0.2),
                        lag_ratio=0.15), run_time=2.4
        )

        link1, line1 = self.make_link(plc, modbus, "telemetria", GREEN)
        link2, line2 = self.make_link(modbus, nodered, "registros", BLUE)
        link3, line3 = self.make_link(nodered, ml, "features", AMBER)
        link4, line4 = self.make_link(ml, db, "diagnóstico", BLUE)
        link5, line5 = self.make_link(ml, fuxa, "estado / alarme", GREEN)
        # A return path from SCADA to the supervisory controller.
        return_line = CurvedArrow(fuxa.get_left() + DOWN * 0.28, plc.get_right() + DOWN * 0.28,
                                  angle=-TAU / 4, color=RED, stroke_width=2.5)
        return_label = Text("comando seguro", font_size=14, color=RED).next_to(return_line, DOWN, buff=0.08)

        self.play(Create(link1), Create(link2), Create(link3), Create(link4), Create(link5), run_time=1.5)
        self.wait(0.3)

        # Telemetry pulses cross the live path.
        for _ in range(2):
            p1, a1 = self.packet(line1, GREEN)
            p2, a2 = self.packet(line2, BLUE)
            p3, a3 = self.packet(line3, AMBER)
            self.add(p1, p2, p3)
            self.play(a1, a2, a3, run_time=0.9)
            self.remove(p1, p2, p3)
        self.wait(0.5)

        # Detail cards under the OT source.
        detail = VGroup(
            Text("Sensores", font_size=17, color=MUTED),
            Text("DI0  DI1  DI2  DI3", font_size=18, color=TEXT),
            Text("Atuadores", font_size=17, color=MUTED),
            Text("DO0  DO1  DO2  DO3", font_size=18, color=TEXT),
        ).arrange(DOWN, aligned_edge=LEFT, buff=0.07).scale(0.75)
        detail.next_to(plc, DOWN, buff=0.2)
        self.play(FadeIn(detail, shift=UP * 0.15), run_time=0.8)

        # Window and deterministic rules appear at the edge layer.
        window = RoundedRectangle(corner_radius=0.08, width=2.35, height=0.55,
                                  stroke_color=AMBER, stroke_width=2, fill_color="#2c2920", fill_opacity=1)
        window_text = Text("[120 amostras]", font_size=18, color=AMBER).move_to(window)
        window_group = VGroup(window, window_text).next_to(nodered, DOWN, buff=0.25)
        self.play(Create(window_group), run_time=0.6)

        # Severity indicator and explainable output.
        sev_title = Text("SEVERIDADE", font_size=14, color=MUTED)
        sev = Text("NORMAL", font_size=23, color=GREEN, weight=BOLD)
        sev_group = VGroup(sev_title, sev).arrange(DOWN, buff=0.05).next_to(ml, DOWN, buff=0.28)
        self.play(FadeIn(sev_group), run_time=0.6)
        self.wait(0.8)
        self.play(Transform(sev, Text("ATENÇÃO", font_size=23, color=AMBER, weight=BOLD).move_to(sev)), run_time=0.8)
        self.wait(0.6)
        self.play(Transform(sev, Text("CRÍTICO", font_size=23, color=RED, weight=BOLD).move_to(sev)),
                  Flash(ml, color=RED, flash_radius=0.5), run_time=0.8)
        self.wait(0.5)

        # Persist and supervise simultaneously.
        p4, a4 = self.packet(line4, BLUE)
        p5, a5 = self.packet(line5, GREEN)
        self.add(p4, p5)
        self.play(a4, a5, run_time=1.0)
        self.remove(p4, p5)
        self.play(Indicate(db, color=BLUE), Indicate(fuxa, color=GREEN), run_time=0.8)

        # SCADA mini status strip.
        status = RoundedRectangle(corner_radius=0.08, width=3.75, height=0.58,
                                  stroke_color=GREEN, stroke_width=2, fill_color="#13231f", fill_opacity=1)
        status_text = Text("TANQUE 72%  •  BOMBA ON  •  ALARME", font_size=13, color=GREEN)
        status_text.move_to(status)
        status_group = VGroup(status, status_text).next_to(fuxa, DOWN, buff=0.38)
        self.play(FadeIn(status_group, shift=UP * 0.12), run_time=0.8)

        # Close the loop and emphasize safety precedence.
        self.play(Create(return_line), FadeIn(return_label), run_time=1.0)
        self.wait(0.5)
        safe = Text("Observabilidade sem perder o intertravamento", font_size=21, color=TEXT, weight=BOLD)
        safe.to_edge(DOWN, buff=0.25).to_edge(LEFT, buff=0.35)
        self.play(FadeIn(safe, shift=UP * 0.15), run_time=1.0)
        self.wait(1.4)
