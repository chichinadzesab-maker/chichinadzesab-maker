import sys
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from io import StringIO
from PyQt5 import QtWidgets, QtCore, QtGui
from matplotlib.backends.backend_qt5agg import FigureCanvasQTAgg as FigureCanvas
from matplotlib.figure import Figure

# --- DATASET ---
data = """Margin Change (%),Client Increase (%),Total Profit ($)
-45.2,185.3,324.7
-38.7,142.6,286.4
-22.4,68.9,307.8
-12.8,32.5,321.6
-5.3,15.2,331.9
-48.9,198.7,298.5
-32.1,95.4,295.2
-18.6,52.3,313.8
-8.4,24.1,327.5
-2.1,8.7,335.2
15.8,-12.4,283.7
8.6,-5.9,305.4
3.2,-1.3,321.9
-28.9,78.2,289.4
-35.4,116.8,278.5
-41.6,158.2,267.3
10.4,-8.2,296.1
-16.2,45.7,319.4
-25.3,63.4,292.7
-50.0,205.0,275.0
-30.5,87.9,281.6
-19.8,56.8,306.9
-9.7,28.4,324.8
-1.5,5.9,337.8
12.7,-9.8,289.3
6.4,-3.2,312.6
-43.9,167.5,254.8
-37.2,128.3,271.9
-27.6,72.5,284.1
-14.9,38.2,320.7
-7.2,19.6,333.4
4.3,-0.8,325.1
-33.8,104.6,273.5
-46.5,176.9,241.2
-21.7,60.4,296.8
-11.3,30.9,322.9
-39.8,136.4,256.7
-24.6,65.7,288.3
-31.9,92.1,267.8
-17.4,49.2,304.6
-6.5,17.8,329.6
0.5,2.1,341.8
9.8,-7.1,301.2
-29.4,81.5,274.9
-42.7,152.8,238.5
-36.5,122.6,259.4
-26.8,69.3,277.5
-20.9,58.1,292.4
-13.6,35.7,315.2
-4.8,13.5,334.7"""

class KIUPremierDashboard(QtWidgets.QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Problem 2.1: Ordinary Least Squares")
        self.setMinimumSize(1400, 900)
        
        self.setStyleSheet("""
            QMainWindow { background-color: #0B0F19; }
            QLabel { color: #E2E8F0; font-family: 'Segoe UI'; }
            QGroupBox { 
                border: 1px solid #1E293B; 
                border-radius: 12px; 
                margin-top: 20px; 
                background-color: #111827;
                color: #38BDF8;
                font-weight: bold;
            }
            QDoubleSpinBox {
                background-color: #1F2937;
                border: 1px solid #334155;
                border-radius: 4px;
                color: #F8FAFC;
                padding: 5px;
            }
        """)
        
        self.df = pd.read_csv(StringIO(data))
        self.compute_ols()
        self.setup_ui()
        self.update_all()

    def compute_ols(self):
        X = self.df[['Client Increase (%)', 'Margin Change (%)']].values
        y = self.df['Total Profit ($)'].values
        X_mat = np.column_stack([np.ones(len(X)), X])
        self.theta = np.linalg.inv(X_mat.T @ X_mat) @ X_mat.T @ y
        self.y_hat = X_mat @ self.theta
        self.residuals = y - self.y_hat
        self.r2 = 1 - (np.sum(self.residuals**2) / np.sum((y - np.mean(y))**2))

    def setup_ui(self):
        central = QtWidgets.QWidget()
        self.setCentralWidget(central)
        layout = QtWidgets.QHBoxLayout(central)

        # LEFT SIDEBAR
        sidebar = QtWidgets.QVBoxLayout()
        logo = QtWidgets.QLabel("OLS\nANALYZER")
        logo.setFont(QtGui.QFont("Segoe UI", 26, QtGui.QFont.Bold))
        logo.setStyleSheet("color: #38BDF8;")
        sidebar.addWidget(logo)

        calc_box = QtWidgets.QGroupBox("PREDICTION ENGINE")
        c_layout = QtWidgets.QVBoxLayout()
        c_layout.addWidget(QtWidgets.QLabel("Client Growth (%)"))
        self.spin_c = QtWidgets.QDoubleSpinBox()
        self.spin_c.setRange(-100, 500); self.spin_c.setValue(20.0)
        self.spin_c.valueChanged.connect(self.update_all)
        c_layout.addWidget(self.spin_c)
        c_layout.addWidget(QtWidgets.QLabel("Margin Shift (%)"))
        self.spin_m = QtWidgets.QDoubleSpinBox()
        self.spin_m.setRange(-100, 100); self.spin_m.setValue(-5.0)
        self.spin_m.valueChanged.connect(self.update_all)
        c_layout.addWidget(self.spin_m)
        self.res_label = QtWidgets.QLabel("$0.00")
        c_layout.addWidget(self.res_label)
        calc_box.setLayout(c_layout)
        sidebar.addWidget(calc_box)
        sidebar.addStretch()
        layout.addLayout(sidebar, 1)

        # CENTER: 3D GRAPH
        self.fig_main = Figure(facecolor='#0B0F19')
        self.canvas_main = FigureCanvas(self.fig_main)
        layout.addWidget(self.canvas_main, 3)

        # RIGHT: SIDE GRAPHS
        self.fig_side = Figure(facecolor='#0B0F19')
        self.canvas_side = FigureCanvas(self.fig_side)
        layout.addWidget(self.canvas_side, 2)

    def update_all(self):
        c_val, m_val = self.spin_c.value() / 100.0, self.spin_m.value() / 100.0
        R0, M0 = 600.0, 0.54
        delta_p = R0 * ( (c_val * M0) + (m_val * (1 + c_val)) )
        
        prefix = "+" if delta_p >= 0 else ""
        self.res_label.setText(f"{prefix}${delta_p:.2f}")
        self.res_label.setStyleSheet(f"color: {'#10B981' if delta_p >= 0 else '#EF4444'}; font-size: 24px; font-weight: bold;")

        # MAIN 3D CENTER
        self.fig_main.clear()
        ax3d = self.fig_main.add_subplot(111, projection='3d')
        ax3d.set_facecolor('#0B0F19')
        ax3d.scatter(self.df['Client Increase (%)'], self.df['Margin Change (%)'], self.df['Total Profit ($)'], 
                     c='#38BDF8', alpha=0.4, s=25, edgecolors='white', linewidth=0.5)
        
        xr = np.linspace(-50, 200, 12); yr = np.linspace(-60, 20, 12)
        XX, YY = np.meshgrid(xr, yr)
        ZZ = self.theta[0] + self.theta[1]*XX + self.theta[2]*YY
        ax3d.plot_surface(XX, YY, ZZ, alpha=0.15, color='#38BDF8')
        
        ax3d.xaxis.pane.set_alpha(0.1)
        ax3d.yaxis.pane.set_alpha(0.1)
        ax3d.zaxis.pane.set_alpha(0.1)
        
        ax3d.set_title("LEARNED REGRESSION PLANE (OLS)", color='white', pad=20)
        ax3d.tick_params(colors='#94A3B8', labelsize=8)
        self.canvas_main.draw()

        # SIDE GRAPHS
        self.fig_side.clear()
        ax_avp = self.fig_side.add_subplot(211)
        ax_avp.set_facecolor('#0B0F19')
        ax_avp.scatter(self.df['Total Profit ($)'], self.y_hat, color='#10B981', alpha=0.5, s=20)
        ax_avp.plot([230, 350], [230, 350], 'r--', alpha=0.4)
        ax_avp.set_title("ACTUAL vs PREDICTED", color='white', fontsize=9)
        ax_avp.tick_params(colors='#94A3B8', labelsize=7)

        ax_res = self.fig_side.add_subplot(212)
        ax_res.set_facecolor('#0B0F19')
        ax_res.scatter(self.y_hat, self.residuals, color='#F472B6', alpha=0.5, s=20)
        ax_res.axhline(0, color='white', linestyle='--', alpha=0.3)
        ax_res.set_title("RESIDUAL DISTRIBUTION", color='white', fontsize=9)
        ax_res.tick_params(colors='#94A3B8', labelsize=7)
        
        self.fig_side.tight_layout()
        self.canvas_side.draw()

if __name__ == "__main__":
    app = QtWidgets.QApplication(sys.argv)
    window = KIUPremierDashboard()
    window.show()
    sys.exit(app.exec_())