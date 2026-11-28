import numpy as np
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d import Axes3D
import seaborn as sns
from sklearn.cluster import DBSCAN, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score, davies_bouldin_score
from sklearn.preprocessing import StandardScaler
from matplotlib.backends.backend_tkagg import FigureCanvasTkAgg
from matplotlib.figure import Figure
import tkinter as tk
from tkinter import ttk, messagebox
from collections import Counter
import warnings
warnings.filterwarnings('ignore')

sns.set_style("whitegrid")
plt.rcParams['font.family'] = 'sans-serif'
np.random.seed(42)

# --- DATA CLASS (NO CHANGES NEEDED) ---

class FootballData:
    
    ATTRIBUTES = ["Pace", "Shooting", "Passing", "Dribbling", "Defending", "Physicality", "Saves"]
    
    STAR_PLAYERS = {
        "Cristiano Ronaldo": {"attrs": [88, 100, 60, 84, 22, 86, 20], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Lionel Messi": {"attrs": [85, 92, 95, 96, 35, 65, 18], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Kylian Mbappé": {"attrs": [97, 90, 82, 94, 38, 75, 12], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Erling Haaland": {"attrs": [89, 94, 70, 78, 48, 95, 15], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Neymar Jr": {"attrs": [86, 82, 88, 94, 38, 62, 18], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Kevin De Bruyne": {"attrs": [74, 85, 95, 88, 48, 72, 16], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Luka Modrić": {"attrs": [72, 79, 90, 89, 72, 64, 15], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Jude Bellingham": {"attrs": [78, 84, 88, 86, 75, 80, 14], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Mohamed Salah": {"attrs": [90, 88, 81, 89, 45, 70, 14], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Virgil van Dijk": {"attrs": [76, 60, 72, 65, 94, 88, 12], "archetype": "THE WALL", "emoji": "🗿"},
        "Sergio Ramos": {"attrs": [74, 52, 76, 68, 91, 89, 14], "archetype": "THE WALL", "emoji": "🗿"},
        "Harry Kane": {"attrs": [70, 92, 88, 82, 52, 78, 13], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Robert Lewandowski": {"attrs": [78, 94, 82, 85, 45, 86, 14], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Antoine Griezmann": {"attrs": [78, 80, 88, 89, 63, 64, 13], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Bernardo Silva": {"attrs": [77, 76, 90, 92, 55, 60, 12], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Phil Foden": {"attrs": [83, 78, 85, 90, 56, 58, 11], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Khvicha Kvaratskhelia": {"attrs": [86, 82, 88, 94, 38, 62, 12], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Rodri": {"attrs": [68, 72, 83, 78, 88, 82, 12], "archetype": "THE WALL", "emoji": "🗿"},
        "Vinícius Júnior": {"attrs": [96, 82, 78, 94, 36, 62, 10], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Pedri": {"attrs": [74, 70, 86, 89, 64, 58, 12], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Gavi": {"attrs": [76, 68, 80, 85, 70, 65, 13], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Bukayo Saka": {"attrs": [88, 80, 82, 87, 58, 66, 11], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Declan Rice": {"attrs": [70, 65, 80, 76, 88, 82, 12], "archetype": "THE WALL", "emoji": "🗿"},
        "João Cancelo": {"attrs": [82, 70, 85, 86, 70, 68, 10], "archetype": "THE WALL", "emoji": "🗿"},
        "Achraf Hakimi": {"attrs": [94, 74, 78, 85, 70, 72, 10], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Rafael Leão": {"attrs": [95, 80, 76, 92, 40, 70, 10], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Marcus Rashford": {"attrs": [93, 83, 74, 85, 42, 68, 11], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Son Heung-min": {"attrs": [88, 88, 80, 86, 56, 70, 10], "archetype": "GOAL MACHINE", "emoji": "⚽"},
        "Frenkie de Jong": {"attrs": [78, 70, 88, 89, 72, 66, 12], "archetype": "THE MAGICIAN", "emoji": "🎪"},
        "Casemiro": {"attrs": [65, 70, 75, 70, 88, 85, 13], "archetype": "THE WALL", "emoji": "🗿"},
        "Giorgi Mamardashvili": {"attrs": [48, 20, 65, 45, 92, 85, 88], "archetype": "SAFE HANDS", "emoji": "🧤"},
        "Thibaut Courtois": {"attrs": [46, 18, 70, 50, 94, 88, 92], "archetype": "SAFE HANDS", "emoji": "🧤"},
        "Alisson Becker": {"attrs": [53, 25, 73, 55, 92, 86, 90], "archetype": "SAFE HANDS", "emoji": "🧤"},
        "Manuel Neuer": {"attrs": [55, 30, 78, 60, 90, 88, 93], "archetype": "SAFE HANDS", "emoji": "🧤"},
        "Jan Oblak": {"attrs": [49, 22, 72, 48, 95, 87, 89], "archetype": "SAFE HANDS", "emoji": "🧤"},
        "Marc-André ter Stegen": {"attrs": [45, 35, 70, 55, 88, 80, 87], "archetype": "SAFE HANDS", "emoji": "🧤"},
        "Gianluigi Buffon": {"attrs": [42, 18, 68, 47, 94, 90, 95], "archetype": "SAFE HANDS", "emoji": "🧤"}
    }
    
    ARCHETYPES = {
        "SAFE HANDS": {"high": ["Saves", "Defending"], "low": ["Shooting", "Pace"], "emoji": "🧤", "color": "#2ecc71"},
        "THE WALL": {"high": ["Defending", "Physicality"], "low": ["Shooting"], "emoji": "🗿", "color": "#e74c3c"},
        "THE MAGICIAN": {"high": ["Dribbling", "Passing"], "low": ["Defending"], "emoji": "🎪", "color": "#9b59b6"},
        "GOAL MACHINE": {"high": ["Shooting", "Pace"], "low": ["Defending"], "emoji": "⚽", "color": "#3498db"}
    }
    
    @staticmethod
    def get_initial_dataset():
        players = []
        names = []
        archetypes = []
        
        for name, data in FootballData.STAR_PLAYERS.items():
            players.append(data["attrs"])
            names.append(name)
            archetypes.append(data["archetype"])
        
        return np.array(players), names, archetypes
    
    @staticmethod
    def calculate_aura(player_attrs):
        top_3_attrs = sorted(player_attrs, reverse=True)[:3]
        base_aura = np.mean(top_3_attrs)
        
        consistency = 100 - np.std(player_attrs)
        
        peak_bonus = (max(player_attrs) - 80) * 0.3 if max(player_attrs) > 80 else 0
        
        aura = base_aura + (consistency * 0.15) + peak_bonus
        aura = min(100, max(0, aura))
        
        return int(aura)
    
    @staticmethod
    def assign_archetype(player_attrs):
        attr_dict = dict(zip(FootballData.ATTRIBUTES, player_attrs))
        scores = {}
        
        for archetype, signature in FootballData.ARCHETYPES.items():
            score = 0
            for attr in signature["high"]:
                if attr_dict[attr] >= 70:
                    score += attr_dict[attr]
            for attr in signature["low"]:
                if attr_dict[attr] <= 50:
                    score += (100 - attr_dict[attr])
            
            scores[archetype] = score
        
        best_archetype = max(scores, key=scores.get)
        
        return best_archetype, scores

# --- DBSCAN FUNCTION ---

def apply_dbscan_manhattan(X_scaled, eps=2.0, min_samples=3): 
    dbscan = DBSCAN(eps=eps, min_samples=min_samples, metric='manhattan')
    labels = dbscan.fit_predict(X_scaled)
    return labels, dbscan

# --- MAIN APP CLASS (IMPLEMENTING CORRECTIONS) ---

class FootballScoutApp:
    
    def __init__(self, root):
        self.root = root
        self.root.title("⚽ AI Football Scout - Player Clustering System")
        self.root.geometry("1300x750")
        self.root.configure(bg='#1a1a2e')
        
        print("🔄 Loading AI Football Scout...")
        self.players, self.names, self.true_archetypes = FootballData.get_initial_dataset()
        self.custom_players = []
        self.custom_names = []
        
        # --- Data Scaling ---
        self.scaler = StandardScaler()
        # Fit the scaler on the initial 0-100 data
        self.scaled_players = self.scaler.fit_transform(self.players) 
        
        print("📊 Running clustering algorithms...")
        # Run clustering on the initial scaled data
        self.run_clustering(self.scaled_players)
        
        self.create_ui()
        
        print("✅ AI Football Scout ready!")
    
    def get_current_data_and_labels(self):
        """
        Helper to get the current combined data, scaled data, and names.
        FIX: Handles empty self.custom_players list to avoid ValueError in np.vstack.
        """
        
        # --- FIX IMPLEMENTED HERE ---
        if self.custom_players:
            # If custom players exist, stack the base players and the custom players
            all_players_unscaled = np.vstack([self.players, np.array(self.custom_players)])
        else:
            # If no custom players, just use the base players array
            all_players_unscaled = self.players
        
        # Continue with scaling and name combining
        # IMPORTANT: Always use the scaler fitted on the initial data to transform current data.
        all_players_scaled = self.scaler.transform(all_players_unscaled) 
        all_names = self.names + self.custom_names
        
        return all_players_unscaled, all_players_scaled, all_names
    
    def run_clustering(self, data_to_cluster):
        
        # --- Use sklearn KMeans (k-means++) ---
        self.kmeans = KMeans(n_clusters=4, random_state=42, n_init='auto') 
        self.kmeans.fit(data_to_cluster)
        
        # DBSCAN (eps adjusted for scaled data)
        self.dbscan_labels, self.dbscan_model = apply_dbscan_manhattan(
            data_to_cluster, 
            eps=2.0, 
            min_samples=3
        )
        
        # K-Means Metrics
        kmeans_labels = self.kmeans.labels_
        if len(set(kmeans_labels)) > 1:
            self.kmeans_silhouette = silhouette_score(data_to_cluster, kmeans_labels)
            self.kmeans_db = davies_bouldin_score(data_to_cluster, kmeans_labels)
            self.kmeans_inertia = self.kmeans.inertia_
            self.kmeans_n_iter = self.kmeans.n_iter_
        else:
            self.kmeans_silhouette = 0
            self.kmeans_db = 0
            self.kmeans_inertia = 0
            self.kmeans_n_iter = 0
        
        # DBSCAN Metrics (Must use the subset of data that is not noise, mask != -1)
        mask = self.dbscan_labels != -1
        dbscan_labels_clusters = self.dbscan_labels[mask]
        
        if len(set(dbscan_labels_clusters)) > 1:
            self.dbscan_silhouette = silhouette_score(data_to_cluster[mask], dbscan_labels_clusters)
            self.dbscan_db = davies_bouldin_score(data_to_cluster[mask], dbscan_labels_clusters)
        else:
            self.dbscan_silhouette = 0
            self.dbscan_db = 0
    
    def create_ui(self):
        title_frame = tk.Frame(self.root, bg='#16213e', height=50)
        title_frame.pack(side=tk.TOP, fill=tk.X)
        
        title = tk.Label(title_frame, text="⚽ AI FOOTBALL SCOUT", 
                         font=("Arial", 18, "bold"), bg='#16213e', fg='#00d4ff')
        title.pack(pady=10)
        
        main_container = tk.Frame(self.root, bg='#1a1a2e')
        main_container.pack(fill=tk.BOTH, expand=True, padx=10, pady=10)
        
        left_panel = tk.Frame(main_container, bg='#0f3460', width=320)
        left_panel.pack(side=tk.LEFT, fill=tk.BOTH, padx=(0, 10))
        left_panel.pack_propagate(False)
        
        self.create_player_creator(left_panel)
        
        right_panel = tk.Frame(main_container, bg='#16213e')
        right_panel.pack(side=tk.LEFT, fill=tk.BOTH, expand=True)
        
        self.create_visualization_area(right_panel)
        
        status_frame = tk.Frame(self.root, bg='#16213e', height=40)
        status_frame.pack(side=tk.BOTTOM, fill=tk.X)
        
        self.status_label = tk.Label(status_frame, 
                                     text=f"📊 {len(self.players)} real players | K-Means: {len(set(self.kmeans.labels_))} clusters | DBSCAN: {len(set(l for l in self.dbscan_labels if l!=-1))} clusters + {sum(self.dbscan_labels==-1)} noise",
                                     font=("Arial", 10), bg='#16213e', fg='#a8dadc')
        self.status_label.pack(pady=10)
    
    def create_player_creator(self, parent):
        header = tk.Label(parent, text="🎮 CREATE PLAYER", 
                          font=("Arial", 12, "bold"), bg='#0f3460', fg='#00d4ff')
        header.pack(pady=10)
        
        name_frame = tk.Frame(parent, bg='#0f3460')
        name_frame.pack(pady=8, padx=15, fill=tk.X)
        
        tk.Label(name_frame, text="Name:", font=("Arial", 9, "bold"),
                 bg='#0f3460', fg='white').pack(anchor='w')
        self.player_name_entry = tk.Entry(name_frame, font=("Arial", 10), width=22)
        self.player_name_entry.insert(0, "Custom Player")
        self.player_name_entry.pack(fill=tk.X, pady=3)
        
        slider_container = tk.Frame(parent, bg='#0f3460')
        slider_container.pack(fill=tk.BOTH, expand=True, padx=15, pady=5)
        
        self.sliders = {}
        for attr in FootballData.ATTRIBUTES:
            self.create_attribute_slider(slider_container, attr)
        
        button_frame = tk.Frame(parent, bg='#0f3460')
        button_frame.pack(side=tk.BOTTOM, pady=10, padx=15, fill=tk.X)
        
        create_btn = tk.Button(button_frame, text="⚽ CREATE PLAYER", 
                               command=self.create_player,
                               font=("Arial", 10, "bold"), bg='#00d4ff', fg='black',
                               relief=tk.RAISED, borderwidth=2, cursor="hand2",
                               height=2)
        create_btn.pack(fill=tk.X, pady=3)
        
        reset_btn = tk.Button(button_frame, text="🔄 RESET", 
                              command=self.reset_sliders,
                              font=("Arial", 9), bg='#e74c3c', fg='white',
                              relief=tk.RAISED, borderwidth=2, cursor="hand2")
        reset_btn.pack(fill=tk.X, pady=3)
        
        view_all_btn = tk.Button(button_frame, text="📊 VIEW ALL", 
                                 command=self.show_all_players,
                                 font=("Arial", 9), bg='#9b59b6', fg='white',
                                 relief=tk.RAISED, borderwidth=2, cursor="hand2")
        view_all_btn.pack(fill=tk.X, pady=3)
    
    def create_attribute_slider(self, parent, attr_name):
        frame = tk.Frame(parent, bg='#0f3460')
        frame.pack(pady=5, padx=15, fill=tk.X)
        
        label_frame = tk.Frame(frame, bg='#0f3460')
        label_frame.pack(fill=tk.X)
        
        label = tk.Label(label_frame, text=attr_name, font=("Arial", 9, "bold"),
                         bg='#0f3460', fg='#00d4ff')
        label.pack(side=tk.LEFT)
        
        value_label = tk.Label(label_frame, text="50", font=("Arial", 9, "bold"),
                               bg='#0f3460', fg='#2ecc71')
        value_label.pack(side=tk.RIGHT)
        
        slider = tk.Scale(frame, from_=0, to=100, orient=tk.HORIZONTAL,
                          bg='#1a1a2e', fg='white', highlightthickness=0,
                          troughcolor='#16213e', activebackground='#00d4ff',
                          length=250, sliderlength=20,
                          command=lambda v: value_label.config(text=v))
        slider.set(50)
        slider.pack(fill=tk.X)
        
        self.sliders[attr_name] = (slider, value_label)
    
    def reset_sliders(self):
        for attr, (slider, value_label) in self.sliders.items():
            slider.set(50)
            value_label.config(text="50")
        self.player_name_entry.delete(0, tk.END)
        self.player_name_entry.insert(0, "Custom Player")
    
    def create_player(self):
        attrs = [self.sliders[attr][0].get() for attr in FootballData.ATTRIBUTES]
        name = self.player_name_entry.get().strip() or f"Player {len(self.custom_players) + 1}"
        
        self.custom_players.append(attrs)
        self.custom_names.append(name)
        
        # Prepare and re-run clustering on combined data
        _, all_players_scaled, _ = self.get_current_data_and_labels()
        self.run_clustering(all_players_scaled) 
        
        archetype, scores = FootballData.assign_archetype(attrs)
        aura = FootballData.calculate_aura(attrs)
        
        self.show_player_card(name, attrs, archetype, aura)
        
        self.update_visualization_with_custom()
        
        total_players = len(self.players) + len(self.custom_players)
        self.status_label.config(
            text=f"📊 {total_players} players ({len(self.custom_players)} custom) | Latest: {name} → {archetype} (Aura: {aura})"
        )
    
    def show_player_card(self, name, attrs, archetype, aura):
        card_window = tk.Toplevel(self.root)
        card_window.title(f"⚽ {name}")
        card_window.geometry("500x600")
        card_window.configure(bg='#0f0f23')
        
        main_frame = tk.Frame(card_window, bg='#0f0f23')
        main_frame.pack(fill=tk.BOTH, expand=True, padx=20, pady=20)
        
        title_frame = tk.Frame(main_frame, bg='#1a1f3a', relief=tk.RAISED, borderwidth=3)
        title_frame.pack(fill=tk.X, pady=(0, 15))
        
        tk.Label(title_frame, text=name.upper(), 
                 font=("Arial", 22, "bold"), bg='#1a1f3a', fg='#00d4ff',
                 pady=15).pack()
        
        emoji = FootballData.ARCHETYPES[archetype]['emoji']
        color = FootballData.ARCHETYPES[archetype]['color']
        
        archetype_frame = tk.Frame(main_frame, bg='#1a1f3a', relief=tk.GROOVE, borderwidth=2)
        archetype_frame.pack(fill=tk.X, pady=10)
        
        tk.Label(archetype_frame, text=f"{emoji}  {archetype}  {emoji}",
                 font=("Arial", 18, "bold"), bg='#1a1f3a', fg=color,
                 pady=12).pack()
        
        aura_canvas = tk.Canvas(archetype_frame, width=400, height=40, bg='#1a1f3a', highlightthickness=0)
        aura_canvas.pack(pady=10)
        
        aura_canvas.create_rectangle(10, 10, 390, 30, fill='#2a2a4a', outline='#00d4ff', width=2)
        aura_width = int((aura / 100) * 380)
        
        if aura >= 90:
            aura_color = '#ffd700'
        elif aura >= 75:
            aura_color = '#00ff88'
        elif aura >= 60:
            aura_color = '#00d4ff'
        else:
            aura_color = '#888888'
        
        aura_canvas.create_rectangle(10, 10, 10 + aura_width, 30, fill=aura_color, outline='')
        aura_canvas.create_text(200, 20, text=f"✨ AURA: {aura} ✨", 
                                font=("Arial", 14, "bold"), fill='white')
        
        stats_frame = tk.Frame(main_frame, bg='#0f0f23')
        stats_frame.pack(fill=tk.BOTH, expand=True, pady=15)
        
        for i, (attr_name, value) in enumerate(zip(FootballData.ATTRIBUTES, attrs)):
            row = tk.Frame(stats_frame, bg='#1a1f3a', relief=tk.FLAT, borderwidth=1)
            row.pack(fill=tk.X, pady=4)
            
            tk.Label(row, text=attr_name, font=("Arial", 11, "bold"),
                     bg='#1a1f3a', fg='#00d4ff', width=12, anchor='w').pack(side=tk.LEFT, padx=10)
            
            bar_canvas = tk.Canvas(row, width=250, height=22, bg='#0a0a15', highlightthickness=0)
            bar_canvas.pack(side=tk.LEFT, padx=5)
            
            bar_width = int((value / 100) * 240)
            if value >= 85:
                bar_color = '#00ff88'
            elif value >= 70:
                bar_color = '#00d4ff'
            elif value >= 50:
                bar_color = '#ffaa00'
            else:
                bar_color = '#ff4444'
            
            bar_canvas.create_rectangle(5, 5, 5 + bar_width, 17, fill=bar_color, outline='')
            bar_canvas.create_text(125, 11, text=str(int(value)), 
                                   font=("Arial", 10, "bold"), fill='white')
            
            tk.Label(row, text=f"{int(value)}", font=("Arial", 11, "bold"),
                     bg='#1a1f3a', fg=bar_color, width=5).pack(side=tk.LEFT, padx=5)
        
        tk.Button(main_frame, text="✓ CLOSE", command=card_window.destroy,
                  font=("Arial", 12, "bold"), bg='#00d4ff', fg='black',
                  cursor="hand2", relief=tk.RAISED, borderwidth=2,
                  padx=30, pady=10).pack(pady=15)
    
    def get_role_recommendation(self, archetype, attrs):
        if archetype == "SAFE HANDS":
            return "🧤 GOALKEEPER: Elite shot-stopping and defensive positioning. Best suited for traditional goalkeeper role."
        elif archetype == "THE WALL":
            return "🗿 DEFENDER: Exceptional defensive and physical attributes. Perfect for center-back or defensive midfielder."
        elif archetype == "THE MAGICIAN":
            return "🎪 MIDFIELDER: Outstanding dribbling and passing. Ideal for creative playmaker or winger role."
        elif archetype == "GOAL MACHINE":
            return "⚽ STRIKER: Elite finishing and pace. Natural striker or forward position recommended."
        else:
            return "⚙️ VERSATILE: Balanced attributes. Can adapt to multiple positions based on team needs."

    def create_visualization_area(self, parent):
        nav_frame = tk.Frame(parent, bg='#16213e')
        nav_frame.pack(side=tk.TOP, fill=tk.X, pady=8)
        
        btn_style = {'font': ('Arial', 9, 'bold'), 'width': 16, 'relief': tk.RAISED,
                     'borderwidth': 2, 'cursor': 'hand2'}
        
        self.view_buttons = []
        
        btn1 = tk.Button(nav_frame, text="📊 Dashboard", command=lambda: self.show_view(0),
                         bg='#3498db', fg='white', **btn_style)
        btn1.pack(side=tk.LEFT, padx=5)
        self.view_buttons.append(btn1)
        
        btn2 = tk.Button(nav_frame, text="🎯 3D Clusters", command=lambda: self.show_view(1),
                         bg='#9b59b6', fg='white', **btn_style)
        btn2.pack(side=tk.LEFT, padx=5)
        self.view_buttons.append(btn2)
        
        btn3 = tk.Button(nav_frame, text="📈 Comparison", command=lambda: self.show_view(2),
                         bg='#e74c3c', fg='white', **btn_style)
        btn3.pack(side=tk.LEFT, padx=5)
        self.view_buttons.append(btn3)
        
        btn4 = tk.Button(nav_frame, text="🎨 Archetypes", command=lambda: self.show_view(3),
                         bg='#16a085', fg='white', **btn_style)
        btn4.pack(side=tk.LEFT, padx=5)
        self.view_buttons.append(btn4)
        
        self.canvas_frame = tk.Frame(parent, bg='white')
        self.canvas_frame.pack(side=tk.TOP, fill=tk.BOTH, expand=True, padx=10, pady=10)
        
        self.current_view = 0
        self.show_view(0)
    
    def update_visualization_with_custom(self):
        """Redraws the current view after a new player is added."""
        self.show_view(self.current_view)
        
    def show_view(self, view_index):
        self.current_view = view_index
        
        colors = ['#3498db', '#9b59b6', '#e74c3c', '#16a085']
        for i, btn in enumerate(self.view_buttons):
            if i == view_index:
                btn.config(relief=tk.SUNKEN, bg=colors[i], fg='yellow')
            else:
                btn.config(relief=tk.RAISED, bg=colors[i], fg='white')
        
        for widget in self.canvas_frame.winfo_children():
            widget.destroy()
        
        if view_index == 0:
            fig = self.create_dashboard_view()
        elif view_index == 1:
            fig = self.create_3d_cluster_view()
        elif view_index == 2:
            fig = self.create_comparison_view()
        elif view_index == 3:
            fig = self.create_archetype_view()
        
        canvas = FigureCanvasTkAgg(fig, master=self.canvas_frame)
        canvas.draw()
        canvas.get_tk_widget().pack(fill=tk.BOTH, expand=True)
    
    def create_dashboard_view(self):
        fig = Figure(figsize=(10, 6), dpi=85, facecolor='white')
        
        # --- Use scaled data for PCA ---
        _, all_players_scaled, all_names = self.get_current_data_and_labels()
        
        pca = PCA(n_components=2, random_state=42)
        coords_2d = pca.fit_transform(all_players_scaled)
        
        # --- Plot 1: K-Means Scatter ---
        ax1 = fig.add_subplot(2, 3, 1)
        scatter1 = ax1.scatter(coords_2d[:, 0], coords_2d[:, 1],
                              c=self.kmeans.labels_, cmap='viridis', s=80,
                              alpha=0.7, edgecolors='black', linewidths=0.8)
        ax1.set_title('K-Means (Euclidean, Scaled)', fontsize=10, fontweight='bold', pad=6)
        ax1.set_xlabel('PC1', fontsize=8, fontweight='bold')
        ax1.set_ylabel('PC2', fontsize=8, fontweight='bold')
        ax1.grid(alpha=0.3, linewidth=0.5)
        ax1.tick_params(labelsize=7)
        cbar1 = fig.colorbar(scatter1, ax=ax1)
        cbar1.ax.tick_params(labelsize=6)
        
        # Annotate players (limit to 10 for clutter)
        for i in range(min(10, len(all_names))):
            ax1.annotate(all_names[i].split()[0], (coords_2d[i, 0], coords_2d[i, 1]),
                         fontsize=5, alpha=0.7, fontweight='bold')
        
        # --- Plot 2: DBSCAN Scatter ---
        ax2 = fig.add_subplot(2, 3, 2)
        mask_noise = self.dbscan_labels == -1
        mask_clusters = self.dbscan_labels != -1
        
        if np.any(mask_clusters):
            scatter2 = ax2.scatter(coords_2d[mask_clusters, 0], coords_2d[mask_clusters, 1],
                                   c=self.dbscan_labels[mask_clusters], cmap='plasma', s=80,
                                   alpha=0.7, edgecolors='black', linewidths=0.8)
            cbar2 = fig.colorbar(scatter2, ax=ax2)
            cbar2.ax.tick_params(labelsize=6)
        
        if np.any(mask_noise):
            ax2.scatter(coords_2d[mask_noise, 0], coords_2d[mask_noise, 1],
                        c='red', s=120, marker='x', linewidths=2,
                        label='Noise', alpha=0.9)
            ax2.legend(fontsize=7)
        
        ax2.set_title('DBSCAN (Manhattan, Scaled)', fontsize=10, fontweight='bold', pad=6)
        ax2.set_xlabel('PC1', fontsize=8, fontweight='bold')
        ax2.set_ylabel('PC2', fontsize=8, fontweight='bold')
        ax2.grid(alpha=0.3, linewidth=0.5)
        ax2.tick_params(labelsize=7)
        
        # --- Plot 3: Cluster Sizes ---
        ax3 = fig.add_subplot(2, 3, 3)
        kmeans_counts = Counter(self.kmeans.labels_)
        dbscan_counts = Counter([l for l in self.dbscan_labels if l != -1])
        
        # Handle the case where clustering returns no valid clusters
        all_indices = sorted(list(set(self.kmeans.labels_)))
        if len(all_indices) > 0 and all_indices[0] == -1: all_indices.pop(0) # Remove DBSCAN noise if present
        
        kmeans_indices = sorted(list(kmeans_counts.keys()))
        dbscan_indices = sorted(list(dbscan_counts.keys()))
        
        all_indices = sorted(list(set(kmeans_indices + dbscan_indices)))
        
        x = np.arange(len(all_indices))
        width = 0.35
        
        # Safely retrieve counts, using 0 for missing clusters
        kmeans_data = [kmeans_counts.get(i, 0) for i in all_indices]
        dbscan_data = [dbscan_counts.get(i, 0) for i in all_indices]
        
        ax3.bar(x - width/2, kmeans_data, width, label='K-Means', color='skyblue', edgecolor='black', linewidth=0.8)
        ax3.bar(x + width/2, dbscan_data, width, label='DBSCAN', color='lightcoral', edgecolor='black', linewidth=0.8)
        
        ax3.set_title('Cluster Sizes', fontsize=10, fontweight='bold', pad=6)
        ax3.set_xlabel('Cluster Index', fontsize=8, fontweight='bold')
        ax3.set_ylabel('Count', fontsize=8, fontweight='bold')
        ax3.legend(fontsize=7)
        ax3.grid(axis='y', alpha=0.3, linewidth=0.5)
        ax3.set_xticks(x)
        ax3.set_xticklabels([str(i) for i in all_indices], fontsize=7)
        
        # --- Plot 4: Metrics ---
        ax4 = fig.add_subplot(2, 3, 4)
        metrics = ['Silhouette', 'Davies-B']
        kmeans_vals = [self.kmeans_silhouette, self.kmeans_db]
        dbscan_vals = [self.dbscan_silhouette, self.dbscan_db]
        
        x_pos = np.arange(len(metrics))
        ax4.bar(x_pos - width/2, kmeans_vals, width, label='K-Means',
                color='#3498db', edgecolor='black', linewidth=0.8)
        ax4.bar(x_pos + width/2, dbscan_vals, width, label='DBSCAN',
                color='#e74c3c', edgecolor='black', linewidth=0.8)
        ax4.set_title('Metrics (Higher Silhouette is Better)', fontsize=10, fontweight='bold', pad=6)
        ax4.set_xticks(x_pos)
        ax4.set_xticklabels(metrics, fontsize=8)
        ax4.legend(fontsize=7)
        ax4.grid(axis='y', alpha=0.3, linewidth=0.5)
        ax4.tick_params(labelsize=7)
        
        # --- Plot 5: Avg Attributes ---
        ax5 = fig.add_subplot(2, 3, 5)
        all_players_unscaled, _, _ = self.get_current_data_and_labels()
        attr_means = np.mean(all_players_unscaled, axis=0) # Use the combined unscaled data
        colors_attr = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22']
        ax5.bar(range(7), attr_means, color=colors_attr, edgecolor='black', linewidth=0.8)
        ax5.set_title('Avg All Player Attributes', fontsize=10, fontweight='bold', pad=6)
        ax5.set_xticks(range(7))
        ax5.set_xticklabels([a[:4] for a in FootballData.ATTRIBUTES], fontsize=7, rotation=45)
        ax5.set_ylabel('Value', fontsize=8, fontweight='bold')
        ax5.grid(axis='y', alpha=0.3, linewidth=0.5)
        ax5.set_ylim(0, 100)
        ax5.tick_params(labelsize=7)
        
        # --- Plot 6: Summary ---
        ax6 = fig.add_subplot(2, 3, 6)
        ax6.axis('off')
        info_text = f"""
📊 SUMMARY

K-MEANS (Euclidean):
• Clusters: {len(set(self.kmeans.labels_))}
• Iters: {self.kmeans_n_iter}
• Inertia: {self.kmeans_inertia:.1f}
• Silhouette: {self.kmeans_silhouette:.3f}

DBSCAN (Manhattan):
• Clusters: {len(set(l for l in self.dbscan_labels if l!=-1))}
• Noise: {sum(self.dbscan_labels==-1)}
• Silhouette: {self.dbscan_silhouette:.3f}

DATASET:
• Players: {len(self.players)}
• Custom: {len(self.custom_players)}
        """
        ax6.text(0.1, 0.5, info_text, fontsize=8, family='monospace',
                 verticalalignment='center', bbox=dict(boxstyle='round', facecolor='wheat', alpha=0.3))
        
        fig.tight_layout(pad=1.5)
        return fig
    
    def create_3d_cluster_view(self):
        fig = Figure(figsize=(10, 5.5), dpi=85, facecolor='white')
        
        # --- Use scaled data for PCA ---
        _, all_players_scaled, _ = self.get_current_data_and_labels()
        
        pca = PCA(n_components=3, random_state=42)
        coords_3d = pca.fit_transform(all_players_scaled)
        
        # --- Plot 1: K-Means 3D ---
        ax1 = fig.add_subplot(1, 2, 1, projection='3d')
        scatter1 = ax1.scatter(coords_3d[:, 0], coords_3d[:, 1], coords_3d[:, 2],
                               c=self.kmeans.labels_, cmap='viridis', s=100,
                               alpha=0.7, edgecolors='black', linewidths=0.8)
        
        # Centroids transformation 
        centroids_scaled = self.kmeans.cluster_centers_
        centroids_3d = pca.transform(centroids_scaled)
        
        ax1.scatter(centroids_3d[:, 0], centroids_3d[:, 1], centroids_3d[:, 2],
                    c='red', s=250, marker='*', edgecolors='black', linewidths=1.5,
                    label='Centroids')
        
        ax1.set_title('K-Means 3D (Euclidean)', fontsize=10, fontweight='bold', pad=8)
        ax1.set_xlabel('PC1', fontsize=8, fontweight='bold')
        ax1.set_ylabel('PC2', fontsize=8, fontweight='bold')
        ax1.set_zlabel('PC3', fontsize=8, fontweight='bold')
        ax1.tick_params(labelsize=7)
        ax1.legend(fontsize=7)
        
        # --- Plot 2: DBSCAN 3D ---
        ax2 = fig.add_subplot(1, 2, 2, projection='3d')
        
        mask_noise = self.dbscan_labels == -1
        mask_clusters = self.dbscan_labels != -1
        
        if np.any(mask_clusters):
            ax2.scatter(coords_3d[mask_clusters, 0], coords_3d[mask_clusters, 1], coords_3d[mask_clusters, 2],
                        c=self.dbscan_labels[mask_clusters], cmap='plasma', s=100,
                        alpha=0.7, edgecolors='black', linewidths=0.8)
        
        if np.any(mask_noise):
            ax2.scatter(coords_3d[mask_noise, 0], coords_3d[mask_noise, 1], coords_3d[mask_noise, 2],
                        c='red', s=150, marker='x', linewidths=2,
                        label='Noise', alpha=0.9)
            ax2.legend(fontsize=7)
            
        ax2.set_title('DBSCAN 3D (Manhattan)', fontsize=10, fontweight='bold', pad=8)
        ax2.set_xlabel('PC1', fontsize=8, fontweight='bold')
        ax2.set_ylabel('PC2', fontsize=8, fontweight='bold')
        ax2.set_zlabel('PC3', fontsize=8, fontweight='bold')
        ax2.tick_params(labelsize=7)
        
        fig.tight_layout(pad=1.5)
        return fig

    def plot_comparison_heatmap(self, ax, X_scaled, labels, names, title):
        
        # Ensure only clustered data is used for centroid calculation
        mask = labels != -1
        X_clustered = X_scaled[mask]
        labels_clustered = labels[mask]
        
        cluster_means = []
        cluster_labels = sorted(list(set(labels_clustered)))
        
        if not cluster_labels:
            ax.axis('off')
            ax.text(0.5, 0.5, "No clusters found (All noise or single cluster).", horizontalalignment='center', verticalalignment='center', transform=ax.transAxes)
            return
            
        for i in cluster_labels:
            mean = np.mean(X_clustered[labels_clustered == i], axis=0)
            cluster_means.append(mean)
            
        cluster_means = np.array(cluster_means)
        
        # Reverse scale the means for interpretable visualization
        unscaled_means = self.scaler.inverse_transform(cluster_means)
        
        sns.heatmap(unscaled_means, 
                    ax=ax, 
                    annot=True, 
                    fmt=".1f", 
                    cmap="YlGnBu", 
                    linewidths=.5, 
                    linecolor='black', 
                    cbar=False, 
                    yticklabels=[f"Cluster {i}" for i in cluster_labels], 
                    xticklabels=FootballData.ATTRIBUTES)
        
        ax.set_title(title, fontsize=10, fontweight='bold', pad=8)
        ax.tick_params(axis='y', rotation=0, labelsize=7)
        ax.tick_params(axis='x', rotation=45, labelsize=7)
        
    def create_comparison_view(self):
        fig = Figure(figsize=(10, 5.5), dpi=85, facecolor='white')

        # --- FIX: Retrieve the current data for plotting ---
        _, all_players_scaled, all_names = self.get_current_data_and_labels()
        
        # Check for clustering success before plotting
        if len(all_players_scaled) < 2 or len(set(self.kmeans.labels_)) < 2:
             ax = fig.add_subplot(111)
             ax.text(0.5, 0.5, "Insufficient data or only a single cluster found for comparison plot.", 
                     horizontalalignment='center', verticalalignment='center', transform=ax.transAxes)
             return fig

        # --- Plot 1: K-Means Cluster Means Heatmap ---
        self.plot_comparison_heatmap(fig.add_subplot(1, 2, 1), 
                                     all_players_scaled, 
                                     self.kmeans.labels_, 
                                     all_names, 
                                     "K-Means Cluster Means (0-100)")
        
        # --- Plot 2: DBSCAN Cluster Means Heatmap ---
        self.plot_comparison_heatmap(fig.add_subplot(1, 2, 2), 
                                     all_players_scaled, 
                                     self.dbscan_labels, 
                                     all_names, 
                                     "DBSCAN Cluster Means (0-100)")
        
        fig.tight_layout(pad=1.5)
        return fig
    
    def plot_radar_chart(self, ax, player_name, attrs, archetype):
        categories = FootballData.ATTRIBUTES
        N = len(categories)
        
        angles = [n / float(N) * 2 * np.pi for n in range(N)]
        angles += angles[:1]
        
        # Scale values from 0-100 to 0-1 for plotting range
        values = np.array(attrs) / 100.0
        values = np.concatenate((values, values[:1]))
        
        color = FootballData.ARCHETYPES[archetype]['color']
        
        ax.set_theta_offset(np.pi / 2)
        ax.set_theta_direction(-1)
        
        # Draw one axe per attribute + add labels
        ax.set_xticks(angles[:-1], categories, color='black', size=7)
        ax.set_yticklabels(["20", "40", "60", "80", "100"], color="grey", size=7)
        ax.set_yticks([0.2, 0.4, 0.6, 0.8, 1.0])
        ax.set_ylim(0, 1)
        
        # Plot data
        ax.plot(angles, values, color=color, linewidth=2, linestyle='solid', label=archetype)
        ax.fill(angles, values, color=color, alpha=0.4)
        
        ax.set_title(player_name, size=8, weight='bold', y=1.1)
        # 
    
    def create_archetype_view(self):
        fig = Figure(figsize=(10, 5.5), dpi=85, facecolor='white')
        
        # Map Archetype names to data points
        all_players_unscaled, _, all_names = self.get_current_data_and_labels()
        
        archetype_map = {}
        for name, attrs in zip(all_names, all_players_unscaled):
            archetype, _ = FootballData.assign_archetype(attrs)
            if archetype not in archetype_map:
                archetype_map[archetype] = []
            archetype_map[archetype].append((name, attrs))
        
        archetypes_list = list(archetype_map.keys())
        num_archetypes = len(archetypes_list)
        
        # Use a maximum of 4 major archetypes for comparison
        if num_archetypes > 4:
            # Sort by size to pick 4 biggest
            archetypes_list.sort(key=lambda k: len(archetype_map[k]), reverse=True)
            archetypes_to_show = archetypes_list[:4]
        else:
            archetypes_to_show = archetypes_list
            
        for i, archetype in enumerate(archetypes_to_show):
            # Calculate the mean attributes for all players in this archetype
            player_data = archetype_map[archetype]
            attrs_list = [p[1] for p in player_data]
            mean_attrs = np.mean(attrs_list, axis=0).tolist()
            
            row = (i // 2) + 1
            col = (i % 2) + 1
            
            ax = fig.add_subplot(2, 2, i + 1, polar=True)
            self.plot_radar_chart(ax, f"Avg {archetype} ({len(player_data)} players)", mean_attrs, archetype)

        if num_archetypes == 0:
            ax = fig.add_subplot(111)
            ax.text(0.5, 0.5, "No player data available to classify archetypes.", horizontalalignment='center', verticalalignment='center', transform=ax.transAxes)
            
        fig.tight_layout(pad=1.5)
        return fig
    
    def show_all_players(self):
        # Retrieve current combined data and labels
        all_players_unscaled, _, all_names = self.get_current_data_and_labels()
        kmeans_labels = self.kmeans.labels_
        dbscan_labels = self.dbscan_labels
        
        list_window = tk.Toplevel(self.root)
        list_window.title("All Player Data and Cluster Assignments")
        list_window.geometry("850x600")
        list_window.configure(bg='#1a1a2e')

        frame = tk.Frame(list_window, bg='#1a1a2e', padx=10, pady=10)
        frame.pack(fill=tk.BOTH, expand=True)

        columns = ("Name", *FootballData.ATTRIBUTES, "K-Means", "DBSCAN", "Archetype", "Aura")
        tree = ttk.Treeview(frame, columns=columns, show="headings")
        
        # Configure columns
        tree.column("Name", width=120, anchor=tk.W)
        for attr in FootballData.ATTRIBUTES:
            tree.column(attr, width=60, anchor=tk.CENTER)
        tree.column("K-Means", width=70, anchor=tk.CENTER)
        tree.column("DBSCAN", width=70, anchor=tk.CENTER)
        tree.column("Archetype", width=120, anchor=tk.W)
        tree.column("Aura", width=50, anchor=tk.CENTER)

        for col in columns:
            tree.heading(col, text=col, anchor=tk.CENTER)

        # Insert data
        for i, (name, attrs) in enumerate(zip(all_names, all_players_unscaled)):
            kmeans_label = kmeans_labels[i]
            dbscan_label = dbscan_labels[i]
            archetype, _ = FootballData.assign_archetype(attrs)
            aura = FootballData.calculate_aura(attrs)
            
            # Format DBSCAN noise
            dbscan_display = 'Noise (-1)' if dbscan_label == -1 else str(dbscan_label)

            values = [name, *attrs, kmeans_label, dbscan_display, archetype, aura]
            
            # Use color tags for better visibility
            tags = ()
            if dbscan_label == -1: tags = ('noise',)
            if 'SAFE HANDS' in archetype: tags = ('gk',)
            if 'GOAL MACHINE' in archetype: tags = ('fw',)

            tree.insert("", tk.END, values=values, tags=tags)

        # Style tags
        tree.tag_configure('noise', background='#ffdddd', foreground='red')
        tree.tag_configure('gk', background='#e0f8e0', foreground='#2ecc71')
        tree.tag_configure('fw', background='#ddeeff', foreground='#3498db')
        
        scrollbar = ttk.Scrollbar(frame, orient="vertical", command=tree.yview)
        tree.configure(yscrollcommand=scrollbar.set)
        
        tree.pack(fill=tk.BOTH, expand=True)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        
        tk.Button(list_window, text="✓ CLOSE", command=list_window.destroy,
                  font=("Arial", 12, "bold"), bg='#00d4ff', fg='black',
                  cursor="hand2", relief=tk.RAISED, borderwidth=2,
                   padx=30, pady=10).pack(pady=10)

if __name__ == '__main__':
    root = tk.Tk()
    app = FootballScoutApp(root)
    root.mainloop()