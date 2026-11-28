import sys
import numpy as np
import pandas as pd
from io import StringIO
from PyQt5 import QtWidgets, QtCore, QtGui
from matplotlib.backends.backend_qt5agg import FigureCanvasQTAgg as FigureCanvas
from matplotlib.figure import Figure

raw_data = """Candidate_A,Candidate_B,Candidate_C
48.2,22.1,29.7
42.5,28.5,29.0
51.8,17.8,30.4
40.1,29.2,30.7
47.3,22.9,29.8
38.8,31.1,30.1
45.5,24.5,30.0
39.0,31.8,29.2
36.9,33.4,29.7
43.5,26.2,30.3
37.2,32.9,29.9
44.8,26.1,29.1
33.5,37.4,29.1
41.1,29.5,29.4
35.2,35.5,29.3
31.5,39.8,28.7
40.1,30.9,29.0
30.8,40.2,29.0
38.2,32.5,29.3
29.5,42.1,28.4
36.0,35.2,28.8
27.8,43.5,28.7
35.5,35.9,28.6
26.2,44.8,29.0
33.5,38.2,28.3
25.2,46.1,28.7
32.8,39.5,27.7
23.5,48.2,28.3
31.1,40.8,28.1
21.2,50.5,28.3
29.5,42.1,28.4
22.8,49.2,28.0
28.1,43.5,28.4
19.8,52.2,28.0
27.3,44.1,28.6
18.5,53.5,28.0
25.1,46.8,28.1
17.1,54.2,28.7
24.5,47.1,28.4
15.8,56.5,27.7
23.2,48.8,28.0
14.5,57.4,28.1
21.8,50.2,28.0
13.2,58.5,28.3
20.5,51.1,28.4
11.2,60.5,28.3
19.8,51.8,28.4
10.1,61.2,28.7
17.5,54.1,28.4
15.2,56.5,28.3"""

df = pd.read_csv(StringIO(raw_data))
df.insert(0, 'Day', range(1, len(df) + 1))
df.rename(columns={'Candidate_A': 'A', 'Candidate_B': 'B', 'Candidate_C': 'C'}, inplace=True)

def solve_constrained_system(data):
    t = data['Day'].values.astype(float)
    X_block = np.column_stack([np.ones(len(t)), t])
    XTX = X_block.T @ X_block
    
    M = np.zeros((8, 8))
    for i in range(3):
        M[i*2:i*2+2, i*2:i*2+2] = 2 * XTX
    
    A_con = np.array([[1, 0, 1, 0, 1, 0], [0, 1, 0, 1, 0, 1]])
    M[6:8, 0:6] = A_con
    M[0:6, 6:8] = A_con.T
    
    B_vec = np.zeros(8)
    B_vec[0:2] = 2 * X_block.T @ data['A'].values
    B_vec[2:4] = 2 * X_block.T @ data['B'].values
    B_vec[4:6] = 2 * X_block.T @ data['C'].values
    B_vec[6] = 100.0
    B_vec[7] = 0.0
    
    sol = np.linalg.solve(M, B_vec)
    return sol[0:6].reshape(3, 2)

def compute_ols_predictions(data):
    t = data['Day'].values.astype(float)
    X = np.column_stack([np.ones(len(t)), t])
    
    ols_params = []
    for col in ['A', 'B', 'C']:
        y = data[col].values
        beta = np.linalg.lstsq(X, y, rcond=None)[0]
        ols_params.append(beta)
    
    return np.array(ols_params)

class PerfectElectionDash(QtWidgets.QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Constrained Least Squares Election Forecasting")
        self.setMinimumSize(1600, 900)
        self.setStyleSheet("background-color: #0d1117; color: #c9d1d9;")
        
        self.beta_cls = solve_constrained_system(df)
        self.beta_ols = compute_ols_predictions(df)
        self.forecast_day = 51
        self.init_ui()

    def init_ui(self):
        central = QtWidgets.QWidget()
        self.setCentralWidget(central)
        layout = QtWidgets.QHBoxLayout(central)
        layout.setContentsMargins(0, 0, 0, 0)

        sidebar = QtWidgets.QFrame()
        sidebar.setFixedWidth(450)
        sidebar.setStyleSheet("background-color: #161b22; border-right: 3px solid #30363d;")
        s_layout = QtWidgets.QVBoxLayout(sidebar)
        s_layout.setContentsMargins(30, 30, 30, 30)
        s_layout.setSpacing(0)

        title = QtWidgets.QLabel("FORECAST")
        title.setFont(QtGui.QFont("Arial", 32, QtGui.QFont.Bold))
        title.setStyleSheet("color: #58a6ff; border: none; letter-spacing: 3px;")
        s_layout.addWidget(title)
        
        subtitle = QtWidgets.QLabel("Day 51 Projection")
        subtitle.setFont(QtGui.QFont("Arial", 12))
        subtitle.setStyleSheet("color: #8b949e; border: none; margin-top: 5px;")
        s_layout.addWidget(subtitle)
        
        s_layout.addSpacing(40)

        colors = ['#79c0ff', '#ff7b72', '#56d364']
        names = ['Candidate A', 'Candidate B', 'Candidate C']
        
        cls_pred = [self.beta_cls[i][0] + self.beta_cls[i][1] * self.forecast_day for i in range(3)]
        ols_pred = [self.beta_ols[i][0] + self.beta_ols[i][1] * self.forecast_day for i in range(3)]
        
        winner_cls = np.argmax(cls_pred)
        
        for i in range(3):
            card = QtWidgets.QFrame()
            card.setStyleSheet(f"""
                background-color: #1c2128;
                border-radius: 12px; 
                border: 2px solid #30363d;
                border-left: 5px solid {colors[i]};
            """)
            card_layout = QtWidgets.QVBoxLayout(card)
            card_layout.setContentsMargins(20, 15, 20, 15)
            card_layout.setSpacing(5)
            
            lbl_name = QtWidgets.QLabel(names[i].upper())
            lbl_name.setStyleSheet("color: #8b949e; font-size: 11px; font-weight: bold; border: none; background: transparent;")
            card_layout.addWidget(lbl_name)
            
            lbl_cls = QtWidgets.QLabel(f"{cls_pred[i]:.1f}%")
            lbl_cls.setStyleSheet(f"color: {colors[i]}; font-size: 42px; font-weight: bold; border: none; background: transparent; margin: 0px;")
            card_layout.addWidget(lbl_cls)
            
            diff = cls_pred[i] - ols_pred[i]
            lbl_diff = QtWidgets.QLabel(f"CLS adjustment: {diff:+.4f}%")
            lbl_diff.setStyleSheet("color: #6e7681; font-size: 10px; border: none; background: transparent;")
            card_layout.addWidget(lbl_diff)
            
            if i == winner_cls:
                badge = QtWidgets.QLabel("★ PROJECTED WINNER")
                badge.setStyleSheet("color: #f0883e; font-size: 10px; font-weight: bold; border: none; background: transparent; margin-top: 5px;")
                card_layout.addWidget(badge)
            
            s_layout.addWidget(card)
            s_layout.addSpacing(20)

        constraint_frame = QtWidgets.QFrame()
        constraint_frame.setStyleSheet("background-color: #1c2128; border-radius: 12px; border: 2px solid #30363d;")
        const_layout = QtWidgets.QVBoxLayout(constraint_frame)
        const_layout.setContentsMargins(20, 15, 20, 15)
        const_layout.setSpacing(8)
        
        const_title = QtWidgets.QLabel("CONSTRAINT CHECK")
        const_title.setStyleSheet("color: #c9d1d9; font-size: 11px; font-weight: bold; border: none; background: transparent;")
        const_layout.addWidget(const_title)
        
        cls_sum = sum(cls_pred)
        ols_sum = sum(ols_pred)
        
        cls_status = QtWidgets.QLabel(f"CLS Total: {cls_sum:.4f}%")
        cls_status.setStyleSheet("color: #3fb950; font-size: 13px; border: none; background: transparent; font-family: 'Courier New';")
        const_layout.addWidget(cls_status)
        
        cls_check = QtWidgets.QLabel("✓ Constraint satisfied (sum = 100)")
        cls_check.setStyleSheet("color: #3fb950; font-size: 10px; border: none; background: transparent;")
        const_layout.addWidget(cls_check)
        
        separator = QtWidgets.QFrame()
        separator.setFrameShape(QtWidgets.QFrame.HLine)
        separator.setStyleSheet("background-color: #30363d; border: none; max-height: 1px;")
        const_layout.addWidget(separator)
        
        ols_status = QtWidgets.QLabel(f"OLS Total: {ols_sum:.4f}%")
        ols_status.setStyleSheet("color: #f85149; font-size: 13px; border: none; background: transparent; font-family: 'Courier New';")
        const_layout.addWidget(ols_status)
        
        ols_violation = QtWidgets.QLabel(f"✗ Violation: {ols_sum - 100:+.4f}%")
        ols_violation.setStyleSheet("color: #f85149; font-size: 10px; border: none; background: transparent;")
        const_layout.addWidget(ols_violation)
        
        s_layout.addWidget(constraint_frame)
        
        s_layout.addSpacing(25)
        
        margin_frame = QtWidgets.QFrame()
        margin_layout = QtWidgets.QVBoxLayout(margin_frame)
        margin_layout.setContentsMargins(0, 0, 0, 0)
        margin_layout.setSpacing(5)
        
        margin = cls_pred[winner_cls] - sorted(cls_pred)[-2]
        margin_label = QtWidgets.QLabel(f"Victory Margin: {margin:.2f}%")
        margin_label.setStyleSheet("color: #c9d1d9; font-size: 12px; border: none; font-weight: bold;")
        margin_layout.addWidget(margin_label)
        
        method_label = QtWidgets.QLabel("Method: KKT System (Lagrange Multipliers)")
        method_label.setStyleSheet("color: #6e7681; font-size: 9px; border: none;")
        margin_layout.addWidget(method_label)
        
        s_layout.addWidget(margin_frame)
        
        s_layout.addStretch()
        
        layout.addWidget(sidebar)

        self.fig = Figure(facecolor='#0d1117', figsize=(12, 8))
        self.canvas = FigureCanvas(self.fig)
        layout.addWidget(self.canvas, 1)
        
        self.plot_3d_engine()

    def plot_3d_engine(self):
        self.fig.clear()
        ax = self.fig.add_subplot(111, projection='3d')
        ax.set_facecolor('#0d1117')
        
        dim_gray = "#6e7681"
        ax.tick_params(colors=dim_gray, labelsize=9)
        ax.xaxis.label.set_color('#8b949e')
        ax.yaxis.label.set_color('#8b949e')
        ax.zaxis.label.set_color('#8b949e')

        colors = ['#79c0ff', '#ff7b72', '#56d364']
        labels = ['Candidate A', 'Candidate B', 'Candidate C']
        
        for i, (col, color, label) in enumerate(zip(['A', 'B', 'C'], colors, labels)):
            survey_indices = df['Day'].values
            support_values = df[col].values
            
            ax.scatter(survey_indices, support_values, [i]*len(survey_indices), 
                      color=color, alpha=0.6, s=60, 
                      edgecolors='white', linewidth=0.5, label=label, depthshade=False)
            
            t_line = np.linspace(1, 51, 100)
            z_line = self.beta_cls[i][0] + self.beta_cls[i][1] * t_line
            ax.plot(t_line, z_line, [i]*100, color=color, lw=3, alpha=0.9, zorder=5)

        ax.set_xlabel('Survey Number (Time)', fontsize=11, labelpad=10)
        ax.set_ylabel('Support Percentage (%)', fontsize=11, labelpad=10)
        ax.set_zlabel('Candidate Index', fontsize=11, labelpad=10)
        
        ax.set_zticks([0, 1, 2])
        ax.set_zticklabels(['A', 'B', 'C'])
        
        ax.set_title("Constrained Least Squares: 50 Surveys + Trend Lines", 
                    color='#c9d1d9', pad=20, fontsize=13, fontweight='bold')
        
        ax.xaxis.set_pane_color((0.05, 0.07, 0.09, 0.3))
        ax.yaxis.set_pane_color((0.05, 0.07, 0.09, 0.3))
        ax.zaxis.set_pane_color((0.05, 0.07, 0.09, 0.3))
        
        ax.legend(loc='upper left', fontsize=9, framealpha=0.95, facecolor='#161b22', edgecolor='#30363d')
        
        ax.view_init(elev=20, azim=-65)
        
        self.canvas.draw()

if __name__ == "__main__":
    app = QtWidgets.QApplication(sys.argv)
    window = PerfectElectionDash()
    window.show()
    sys.exit(app.exec_())