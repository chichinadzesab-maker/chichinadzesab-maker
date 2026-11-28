# -*- coding: utf-8 -*-
"""
PriceBe - Product Clustering System (Enhanced Visual and Interactive Version)
Implements: Tooltips, Click-to-Highlight, Elbow Method, DBSCAN Tuning, and Cluster Radar Charts.
"""

import tkinter as tk
from tkinter import ttk, messagebox
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from matplotlib.backends.backend_tkagg import FigureCanvasTkAgg
from sklearn.cluster import KMeans, DBSCAN, AffinityPropagation
from sklearn.metrics import silhouette_score, davies_bouldin_score
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
import time
from matplotlib.colors import ListedColormap
# Matplotlib radar chart fix
from matplotlib.projections import get_projection_class
from math import pi

# ======================
# ENHANCED COLOR PALETTE
# ======================
COLORS = {
    'bg': '#2c3e50',      # Dark blue/gray background (Dark Theme)
    'card': '#34495e',    # Slightly lighter card background
    'primary': '#3498db', # Vibrant blue
    'secondary': '#95a5a6', # Light gray
    'success': '#2ecc71', # Green
    'warning': '#f39c12', # Orange
    'danger': '#e74c3c', # Red
    'info': '#3498db',

    # Text Colors
    'text': '#ecf0f1',    # Off-white text
    'title': '#ecf0f1',

    # Vibrant cluster colors
    'cluster0': '#f1c40f',  # Yellow
    'cluster1': '#9b59b6',  # Amethyst Purple
    'cluster2': '#1abc9c',  # Turquoise
    'noise': '#7f8c8d',     # Gray for noise

    # Brighter marker colors
    'marker0': '#f1c40f',
    'marker1': '#9b59b6',
    'marker2': '#1abc9c',
    'marker_noise': '#7f8c8d',
    'highlight': '#e74c3c' # Highlight color (Red)
}

# Custom vibrant colormaps (using up to 4 clusters for robustness)
VIBRANT_CMAP = ListedColormap([
    COLORS['marker0'],
    COLORS['marker1'],
    COLORS['marker2'],
    '#3498db' # A fourth color for potential AP/DBSCAN clusters
])

# ======================
# DATA PREPARATION
# ======================
def load_data():
    """Load, scale, and prepare the product data for mathematical correctness"""
    products = [
        "iPhone 14", "Samsung Galaxy S22", "MacBook Air M2", "iPad 10th Gen", "Apple Watch Series 9",
        "Sony WH-1000XM5", "Nintendo Switch", "Dyson V15 Vacuum", "Kindle Paperwhite", "AirPods Pro 2",
        "Google Pixel 8", "Bose QC45", "Fitbit Charge 6", "Logitech MX Master 3S", "GoPro HERO 12",
        "Samsung 4K TV 55\"", "Sony PS5", "Xbox Series X", "JBL Flip 6", "Apple Magic Keyboard",
        "ASUS ROG Laptop", "Acer Nitro 5", "MSI Gaming Monitor", "HP Envy Printer", "Samsung SSD 1TB",
        "WD HDD 2TB", "ASUS Router AX5400", "Philips Air Fryer", "Instant Pot Pro", "Nutribullet Blender",
        "Oral-B Electric Brush", "Braun Beard Trimmer", "Nespresso Vertuo", "Xiaomi Robot Vacuum",
        "Ring Doorbell 4", "Anker Powerbank", "Samsung Tablet A8", "Apple TV 4K", "Google Chromecast",
        "JBL Charge 5", "Logitech C920 Webcam", "Razer Gaming Mouse", "TP-Link Smart Plug",
        "Sony Bluetooth Speaker", "Canon EOS M50 Camera", "Fujifilm Instax Mini", "Xiaomi Redmi Note 12",
        "Huawei FreeBuds 5", "Bose Sport Earbuds", "Jabra Elite 7 Pro"
    ]

    raw_data = [
        [750, 20, 5, 95, 90], [680, 18, 6, 92, 88], [1100, 25, 7, 97, 93],
        [430, 15, 4, 90, 85], [399, 12, 3, 94, 87], [320, 10, 5, 93, 90],
        [299, 8, 6, 89, 84], [600, 22, 5, 96, 91], [130, 5, 4, 88, 82],
        [249, 7, 3, 92, 86], [720, 17, 5, 93, 89], [279, 6, 4, 91, 84],
        [159, 5, 3, 87, 80], [110, 4, 2, 90, 82], [399, 10, 4, 92, 85],
        [499, 25, 7, 89, 83], [499, 18, 6, 95, 90], [499, 16, 6, 93, 88],
        [110, 5, 3, 88, 79], [99, 3, 3, 91, 80], [1400, 28, 8, 94, 89],
        [799, 20, 7, 87, 82], [349, 15, 5, 90, 84], [220, 12, 4, 88, 81],
        [129, 3, 2, 96, 92], [80, 5, 3, 85, 78], [199, 6, 3, 92, 87],
        [150, 10, 4, 89, 83], [160, 12, 4, 91, 85], [79, 5, 3, 86, 78],
        [59, 5, 3, 87, 82], [39, 4, 3, 84, 77], [159, 7, 3, 90, 83],
        [290, 18, 6, 91, 86], [199, 8, 4, 90, 84], [49, 3, 3, 92, 89],
        [220, 11, 5, 86, 80], [129, 4, 3, 93, 88], [49, 3, 3, 89, 82],
        [149, 5, 4, 90, 83], [69, 4, 3, 88, 79], [55, 4, 2, 86, 77],
        [25, 2, 2, 85, 80], [199, 7, 4, 90, 84], [699, 20, 8, 93, 87],
        [99, 5, 3, 88, 81], [220, 10, 5, 86, 80], [129, 7, 3, 88, 82],
        [149, 7, 3, 90, 85], [159, 8, 3, 92, 87]
    ]

    raw_data_np = np.array(raw_data)
    
    # Scale the raw data for mathematical correctness (avoid Price dominance)
    scaler = StandardScaler()
    scaled_data = scaler.fit_transform(raw_data_np) 

    # Need the scaler for inverse transform to get unscaled cluster centers for the radar chart
    return products, raw_data_np, scaled_data, scaler

def create_matrices(scaled_data):
    """Create 5x5 difference matrices for each product using scaled data"""
    matrices = []
    for traits in scaled_data:
        matrix = np.zeros((5, 5))
        for i in range(5):
            for j in range(5):
                # Compute absolute difference between scaled traits
                matrix[i][j] = abs(traits[i] - traits[j])
        matrices.append(matrix)
    return np.array(matrices)

def compute_distances(matrices):
    """Compute Chebyshev and Manhattan distance matrices"""
    n = len(matrices)
    flat_matrices = matrices.reshape(n, -1) # 25-dimensional vector

    chebyshev_dist = np.zeros((n, n))
    manhattan_dist = np.zeros((n, n))

    for i in range(n):
        for j in range(n):
            chebyshev_dist[i, j] = np.max(np.abs(flat_matrices[i] - flat_matrices[j]))
            manhattan_dist[i, j] = np.sum(np.abs(flat_matrices[i] - flat_matrices[j]))

    return chebyshev_dist, manhattan_dist, flat_matrices

def calculate_elbow(flat_matrices, max_k=10):
    """Calculate inertia for K-Means Elbow Method"""
    inertia = []
    max_k = min(len(flat_matrices), max_k)
    k_range = range(1, max_k + 1)
    
    for k in k_range:
        # Use K-Means on the feature vectors (flat matrices)
        kmeans = KMeans(n_clusters=k, random_state=42, n_init=20)
        kmeans.fit(flat_matrices)
        inertia.append(kmeans.inertia_)
        
    return k_range, inertia

# ======================
# CLUSTERING FUNCTIONS
# ======================
def run_clustering(chebyshev_dist, manhattan_dist, flat_matrices, n_clusters_kmeans, eps_dbscan, min_samples_dbscan):
    """Run all three clustering algorithms with enhanced stability checks and dynamic params"""
    results = {}
    n_samples = len(flat_matrices)

    # K-Means (dynamic clusters)
    try:
        start = time.time()
        kmeans = KMeans(n_clusters=n_clusters_kmeans, random_state=42, n_init=20)
        kmeans_labels = kmeans.fit_predict(flat_matrices) 
        
        kmeans_silhouette, kmeans_db = -1, -1
        if n_clusters_kmeans > 1 and n_samples >= 2:
            kmeans_silhouette = silhouette_score(chebyshev_dist, kmeans_labels, metric='precomputed')
            kmeans_db = davies_bouldin_score(flat_matrices, kmeans_labels)
        
        results['kmeans'] = {
            'labels': kmeans_labels, 'model': kmeans, 
            'silhouette': kmeans_silhouette, 'db_score': kmeans_db, 
            'time': (time.time() - start) * 1000, 'error': None, 'n_clusters': n_clusters_kmeans
        }
    except Exception as e:
        results['kmeans'] = {'labels': np.zeros(n_samples), 'model': None, 'silhouette': -1, 'db_score': -1, 'time': 0, 'error': str(e), 'n_clusters': 0}

    # DBSCAN (dynamic parameters)
    try:
        start = time.time()
        dbscan = DBSCAN(eps=eps_dbscan, min_samples=min_samples_dbscan, metric='precomputed') 
        dbscan_labels = dbscan.fit_predict(manhattan_dist)
        
        unique_labels = np.unique(dbscan_labels)
        n_clusters = len(unique_labels) - (1 if -1 in unique_labels else 0)
        
        dbscan_silhouette, dbscan_db = -1, -1
        
        if n_clusters > 1:
            non_noise_indices = dbscan_labels != -1
            if np.sum(non_noise_indices) >= 2: 
                dbscan_silhouette = silhouette_score(
                    manhattan_dist[non_noise_indices][:, non_noise_indices], 
                    dbscan_labels[non_noise_indices], 
                    metric='precomputed'
                )
                dbscan_db = davies_bouldin_score(
                    flat_matrices[non_noise_indices], 
                    dbscan_labels[non_noise_indices]
                )
        
        results['dbscan'] = {
            'labels': dbscan_labels, 'model': dbscan, 
            'silhouette': dbscan_silhouette, 'db_score': dbscan_db, 
            'time': (time.time() - start) * 1000, 
            'noise': np.sum(dbscan_labels == -1), 'error': None, 'n_clusters': n_clusters
        }
    except Exception as e:
        results['dbscan'] = {'labels': np.zeros(n_samples), 'model': None, 'silhouette': -1, 'db_score': -1, 'time': 0, 'noise': 0, 'error': str(e), 'n_clusters': 0}

    # Affinity Propagation (fixed)
    try:
        start = time.time()
        similarity = -chebyshev_dist
        ap = AffinityPropagation(affinity='precomputed', random_state=42, damping=0.9)
        ap_labels = ap.fit_predict(similarity)
        
        n_clusters = ap.cluster_centers_indices_.shape[0]
        ap_silhouette, ap_db = -1, -1
        
        if n_clusters > 1 and n_samples >= 2:
            ap_silhouette = silhouette_score(chebyshev_dist, ap_labels, metric='precomputed')
            ap_db = davies_bouldin_score(flat_matrices, ap_labels)
        
        results['ap'] = {
            'labels': ap_labels, 'model': ap, 
            'silhouette': ap_silhouette, 'db_score': ap_db, 
            'time': (time.time() - start) * 1000, 'error': None, 'n_clusters': n_clusters
        }
    except Exception as e:
        results['ap'] = {'labels': np.zeros(n_samples), 'model': None, 'silhouette': -1, 'db_score': -1, 'time': 0, 'error': str(e), 'n_clusters': 0}
        print(f"Affinity Propagation failed: {e}") 

    return results

# ======================
# TKINTER GUI APPLICATION
# ======================
class PriceBeApp:
    def __init__(self, root):
        self.root = root
        self.root.title("PriceBe - Product Clustering System") 
        self.root.geometry("1400x900") # Increased size
        self.root.configure(bg=COLORS['bg'])

        # Load data (returns raw data and scaled data for clustering)
        self.products, self.raw_data, self.scaled_data, self.scaler = load_data()
        self.product_matrices = create_matrices(self.scaled_data)
        self.chebyshev_dist, self.manhattan_dist, self.flat_matrices = compute_distances(self.product_matrices)

        # Matplotlib variables
        self.main_fig = None
        self.axs = None
        self.canvas = None
        self.scatter_plot = None
        self.highlight_point = None

        # Clustering variables
        self.results = None
        self.kmeans_inertia = None
        self.kmeans_k_range = None
        self.highlighted_product_index = -1

        # Dynamic parameters
        self.kmeans_n_clusters = tk.IntVar(value=3)
        self.dbscan_eps = tk.DoubleVar(value=3.0)
        self.dbscan_min_samples = tk.IntVar(value=4)
        
        # Create UI
        self.create_ui()

    # --- UI Creation ---
    def create_ui(self):
        """Create the user interface with dark styling"""
        # Configure styles for dark theme
        style = ttk.Style()
        style.theme_use('default') 
        style.configure('TFrame', background=COLORS['bg'])
        style.configure('TLabel', background=COLORS['bg'], foreground=COLORS['text'], font=('Helvetica', 10))
        style.configure('TButton', font=('Helvetica', 10, 'bold'), padding=6, foreground=COLORS['bg'], background=COLORS['primary'])
        style.map('TButton', background=[('active', COLORS['info'])])
        
        style.configure('Treeview', font=('Helvetica', 9), background=COLORS['card'], foreground=COLORS['text'], fieldbackground=COLORS['card'])
        style.map('Treeview', background=[('selected', COLORS['primary'])])
        style.configure('Treeview.Heading', font=('Helvetica', 10, 'bold'), background=COLORS['secondary'], foreground=COLORS['title'])
        style.configure('TLabelframe', background=COLORS['bg'], foreground=COLORS['text'])
        style.configure('TLabelframe.Label', background=COLORS['bg'], foreground=COLORS['title'], font=('Helvetica', 10, 'bold'))


        # Main container
        main_frame = ttk.Frame(self.root, padding="10")
        main_frame.pack(fill=tk.BOTH, expand=True)

        # Title
        title_label = ttk.Label(main_frame, text="PriceBe - Product Clustering System",
                                 font=('Helvetica', 18, 'bold'), foreground=COLORS['primary'])
        title_label.pack(pady=10)

        # Control Frame and Notebook
        control_notebook_frame = ttk.Frame(main_frame)
        control_notebook_frame.pack(fill=tk.BOTH, expand=True, pady=5)
        
        # Left Side: Controls
        self.control_panel = ttk.Frame(control_notebook_frame, width=300)
        self.control_panel.pack(side=tk.LEFT, fill=tk.Y, padx=5, ipadx=5)
        self.control_panel.pack_propagate(False) # Keep width fixed

        self.create_control_panel()

        # Right Side: Notebook
        self.notebook = ttk.Notebook(control_notebook_frame)
        self.notebook.pack(side=tk.RIGHT, fill=tk.BOTH, expand=True)

        # Panel Creation
        self.browser_frame = ttk.Frame(self.notebook)
        self.vis_frame = ttk.Frame(self.notebook)
        self.comp_frame = ttk.Frame(self.notebook)
        self.model_frame = ttk.Frame(self.notebook) # New for Elbow Plot/Radar Chart

        self.notebook.add(self.browser_frame, text="🛒 Product Browser")
        self.notebook.add(self.vis_frame, text="📈 PCA Visuals")
        self.notebook.add(self.model_frame, text="🧠 Model Diagnostics")
        self.notebook.add(self.comp_frame, text="📊 Comparison & Summary")

        # Initialize views
        self.create_browser_panel()
        self.create_visualization_panel()
        self.create_model_diagnostics_panel()
        self.create_comparison_panel()
        
        # --- Automatically display the core matrix concept ---
        # The default product (index 0) will be selected in the Combobox
        self.show_heatmap() 
        
        # Status bar
        self.status_bar = ttk.Label(main_frame, text="Ready", relief=tk.SUNKEN, anchor=tk.W, background=COLORS['secondary'], foreground=COLORS['bg'])
        self.status_bar.pack(fill=tk.X, pady=(5, 0))

    def create_control_panel(self):
        """Creates the control panel with buttons and parameter sliders."""
        
        # Action Buttons Frame
        action_frame = ttk.LabelFrame(self.control_panel, text=" Actions ")
        action_frame.pack(fill=tk.X, padx=5, pady=5)
        
        ttk.Button(action_frame, text="🚀 Run Clustering", command=self.run_clustering).pack(fill=tk.X, pady=5, padx=5)
        ttk.Button(action_frame, text="📐 Calculate Elbow Method", command=self.calculate_elbow_method).pack(fill=tk.X, pady=5, padx=5)
        ttk.Button(action_frame, text="💾 Save Results (CSV)", command=self.save_results).pack(fill=tk.X, pady=5, padx=5)

        # K-Means Parameters Frame
        kmeans_frame = ttk.LabelFrame(self.control_panel, text=" K-Means Params ")
        kmeans_frame.pack(fill=tk.X, padx=5, pady=5)
        
        ttk.Label(kmeans_frame, text="Number of Clusters (k):").pack(anchor=tk.W, padx=5, pady=(5,0))
        ttk.Spinbox(kmeans_frame, from_=2, to=len(self.products) - 1, textvariable=self.kmeans_n_clusters, width=5).pack(anchor=tk.W, padx=5, pady=(0,5))
        
        # DBSCAN Parameters Frame
        dbscan_frame = ttk.LabelFrame(self.control_panel, text=" DBSCAN Params ")
        dbscan_frame.pack(fill=tk.X, padx=5, pady=5)

        ttk.Label(dbscan_frame, text="Epsilon ($\epsilon$):").pack(anchor=tk.W, padx=5, pady=(5,0))
        ttk.Scale(dbscan_frame, from_=0.1, to=5.0, orient=tk.HORIZONTAL, variable=self.dbscan_eps, command=lambda v: self.update_dbscan_label('eps')).pack(fill=tk.X, padx=5)
        self.eps_label = ttk.Label(dbscan_frame, text=f"Value: {self.dbscan_eps.get():.1f}")
        self.eps_label.pack(anchor=tk.W, padx=5, pady=(0, 5))

        ttk.Label(dbscan_frame, text="Min Samples:").pack(anchor=tk.W, padx=5, pady=(5,0))
        ttk.Scale(dbscan_frame, from_=2, to=10, orient=tk.HORIZONTAL, variable=self.dbscan_min_samples, command=lambda v: self.update_dbscan_label('min')).pack(fill=tk.X, padx=5)
        self.min_samples_label = ttk.Label(dbscan_frame, text=f"Value: {self.dbscan_min_samples.get()}")
        self.min_samples_label.pack(anchor=tk.W, padx=5, pady=(0, 5))

    def update_dbscan_label(self, param):
        """Updates DBSCAN parameter labels dynamically."""
        if param == 'eps':
            self.eps_label.config(text=f"Value: {self.dbscan_eps.get():.1f}")
        elif param == 'min':
            self.min_samples_label.config(text=f"Value: {self.dbscan_min_samples.get()}")

    def create_browser_panel(self):
        """Create the product browser panel and bind events."""
        # Treeview for products
        columns = ('Product', 'Price', 'Shipping', 'Delivery', 'Rating', 'Refund', 'K-Means', 'DBSCAN', 'AP')
        self.tree = ttk.Treeview(self.browser_frame, columns=columns, show='headings')

        for col in columns:
            self.tree.heading(col, text=col)
            self.tree.column(col, width=100, anchor=tk.CENTER)
        self.tree.column('Product', width=150, anchor=tk.W)

        self.tree.pack(fill=tk.BOTH, expand=True)

        scrollbar = ttk.Scrollbar(self.browser_frame, orient=tk.VERTICAL, command=self.tree.yview)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        self.tree.configure(yscrollcommand=scrollbar.set)

        # Add initial product data
        for i, product in enumerate(self.products):
            traits = self.raw_data[i] # Use raw data for display
            self.tree.insert('', tk.END, values=(
                product, traits[0], traits[1], traits[2], traits[3], traits[4], 'N/A', 'N/A', 'N/A'
            ), iid=str(i)) # Use index as iid for easy update

        # Tag configuration for colors
        self.tree.tag_configure('cluster0', background=COLORS['cluster0'], foreground=COLORS['bg'])
        self.tree.tag_configure('cluster1', background=COLORS['cluster1'], foreground='white')
        self.tree.tag_configure('cluster2', background=COLORS['cluster2'], foreground=COLORS['bg'])
        self.tree.tag_configure('noise', background=COLORS['noise'], foreground='white')

        # Bind click event for highlighting
        self.tree.bind('<<TreeviewSelect>>', self.on_product_select)


    def create_visualization_panel(self):
        """Create the visualization panel containers."""
        # Top half: PCA plot
        self.fig_container = ttk.Frame(self.vis_frame)
        self.fig_container.pack(fill=tk.BOTH, expand=True, side=tk.TOP, pady=5)
        self.fig_placeholder = ttk.Label(self.fig_container, text="Run clustering to see PCA Visualizations", background=COLORS['bg'], foreground=COLORS['text'])
        self.fig_placeholder.pack(pady=100)

        # Bottom half: Heatmap Viewer
        heatmap_frame = ttk.LabelFrame(self.vis_frame, text=" 🌟 Feature Difference Matrix Heatmap (Clustering Input) 🌟 ")
        heatmap_frame.pack(fill=tk.X, expand=False, side=tk.BOTTOM, padx=5, pady=5)
        
        self.heatmap_control_frame = ttk.Frame(heatmap_frame)
        self.heatmap_control_frame.pack(fill=tk.X, pady=5, padx=5)

        ttk.Label(self.heatmap_control_frame, text="Select Product:").pack(side=tk.LEFT, padx=5)
        self.product_var = tk.StringVar(value=self.products[0])
        self.product_dropdown = ttk.Combobox(self.heatmap_control_frame, textvariable=self.product_var, values=self.products, state='readonly', width=30)
        self.product_dropdown.pack(side=tk.LEFT, padx=5)
        self.product_dropdown.bind('<<ComboboxSelected>>', lambda e: self.show_heatmap())

        ttk.Button(self.heatmap_control_frame, text="Show Matrix", command=self.show_heatmap).pack(side=tk.LEFT, padx=10)

        self.heatmap_canvas_frame = ttk.Frame(heatmap_frame)
        self.heatmap_canvas_frame.pack(fill=tk.BOTH, expand=True, padx=5, pady=5)
        ttk.Label(self.heatmap_canvas_frame, text="Select a product and click 'Show Heatmap'").pack(pady=10)


    def create_model_diagnostics_panel(self):
        """Create the panel for the Elbow plot and Radar chart."""
        # Top: Elbow Plot
        self.elbow_frame = ttk.LabelFrame(self.model_frame, text=" K-Means Elbow Method (Inertia vs. k) ")
        self.elbow_frame.pack(fill=tk.BOTH, expand=True, padx=5, pady=5, side=tk.TOP, anchor=tk.N)
        ttk.Label(self.elbow_frame, text="Click 'Calculate Elbow Method' to populate this plot.", background=COLORS['bg'], foreground=COLORS['text']).pack(pady=50)

        # Bottom: Radar Chart
        self.radar_frame = ttk.LabelFrame(self.model_frame, text=" K-Means Cluster Profiles (Radar Chart) ")
        self.radar_frame.pack(fill=tk.BOTH, expand=True, padx=5, pady=5, side=tk.BOTTOM, anchor=tk.S)
        ttk.Label(self.radar_frame, text="Run clustering to visualize cluster profiles.", background=COLORS['bg'], foreground=COLORS['text']).pack(pady=50)

    def create_comparison_panel(self):
        """Create the comparison panel with styled text."""
        # Ensure the Text widget is ready to receive content
        self.comparison_text = tk.Text(self.comp_frame, wrap=tk.WORD, height=10,
                                      bg=COLORS['card'], fg=COLORS['text'], font=('Courier', 10), padx=10, pady=10, insertbackground=COLORS['text'])
        self.comparison_text.pack(fill=tk.BOTH, expand=True, padx=10, pady=10)

        scrollbar = ttk.Scrollbar(self.comp_frame, orient=tk.VERTICAL, command=self.comparison_text.yview)
        scrollbar.pack(side=tk.RIGHT, fill=tk.Y)
        self.comparison_text.config(yscrollcommand=scrollbar.set)

        self.comparison_text.insert(tk.END, "Run clustering to see comparison results.")
        
        # Text Tag for styling
        self.comparison_text.tag_configure('title', font=('Courier', 12, 'bold'), foreground=COLORS['primary'])
        self.comparison_text.tag_configure('subtitle', font=('Courier', 10, 'bold'), foreground=COLORS['success'])
        self.comparison_text.tag_configure('best', font=('Courier', 10, 'bold'), foreground=COLORS['warning'])


    # --- Matplotlib Utilities ---
    def init_figure_canvas(self):
        """Initializes and embeds the Matplotlib figure/canvas only when needed."""
        if self.canvas is None:
            # Matplotlib style configuration (Dark Mode)
            plt.style.use('dark_background')
            plt.rcParams.update({
                'font.size': 10, 'axes.linewidth': 1.5, 'axes.edgecolor': COLORS['secondary'],
                'grid.color': COLORS['card'], 'grid.linestyle': '--', 'grid.linewidth': 0.5,
                'figure.facecolor': COLORS['card'], 'axes.facecolor': COLORS['card'],
                'text.color': COLORS['text'], 'axes.labelcolor': COLORS['text'], 
                'xtick.color': COLORS['text'], 'ytick.color': COLORS['text'],
            })
            # Initialize Matplotlib figure and canvas
            self.main_fig = plt.figure(figsize=(10, 8)) 
            self.axs = self.main_fig.subplots(2, 2)
            self.main_fig.tight_layout(pad=3.0)
            
            # Clear the placeholder label and embed the canvas
            self.fig_placeholder.pack_forget()
            self.canvas = FigureCanvasTkAgg(self.main_fig, master=self.fig_container)
            self.canvas.draw()
            self.canvas.get_tk_widget().pack(fill=tk.BOTH, expand=True)

    # --- Actions and Logic ---
    def run_clustering(self):
        """Run all clustering algorithms and update UI"""
        self.status_bar.config(text=f"Running clustering with K={self.kmeans_n_clusters.get()}, $\epsilon$={self.dbscan_eps.get():.1f}, MinPts={self.dbscan_min_samples.get()}...")
        self.root.update()

        try:
            self.init_figure_canvas()
            
            self.results = run_clustering(
                self.chebyshev_dist, self.manhattan_dist, self.flat_matrices,
                self.kmeans_n_clusters.get(), self.dbscan_eps.get(), self.dbscan_min_samples.get()
            )

            for algo, res in self.results.items():
                if res['error']:
                    print(f"Non-fatal error in {algo}: {res['error']}")

            self.update_results()
            self.status_bar.config(text="✅ Clustering completed. Check Visualizations and Comparison.")

        except Exception as e:
            self.status_bar.config(text=f"❌ Critical App Error: {str(e)}")
            print(f"Critical App Error during update: {e}")

    def update_results(self):
        """Update the UI with clustering results and colors"""
        if self.results is None: return

        # Reset highlight index
        self.highlighted_product_index = -1

        # Update product browser with colors
        for i, product in enumerate(self.products):
            item = self.tree.get_children()[i]
            
            kmeans_labels = self.results['kmeans'].get('labels', np.zeros(len(self.products)))
            dbscan_labels = self.results['dbscan'].get('labels', np.zeros(len(self.products)))
            ap_labels = self.results['ap'].get('labels', np.zeros(len(self.products)))
            
            kmeans_cluster = int(kmeans_labels[i])
            dbscan_cluster = int(dbscan_labels[i])
            ap_cluster = int(ap_labels[i])

            tags = [f'cluster{kmeans_cluster}'] if 0 <= kmeans_cluster < 3 else []
            if kmeans_cluster == -1: tags = ['noise'] # For robustness if K-Means failed

            dbscan_display = f"C{dbscan_cluster}" if dbscan_cluster != -1 else "Noise (-1)"
            ap_display = f"C{ap_cluster}"

            self.tree.item(item, values=(
                product, self.raw_data[i][0], self.raw_data[i][1], self.raw_data[i][2],
                self.raw_data[i][3], self.raw_data[i][4],
                f"C{kmeans_cluster}", dbscan_display, ap_display
            ), tags=tags)

        # Update visualizations
        self.create_visualizations()
        # Update diagnostics (Radar Chart)
        self.create_radar_chart()
        # Update comparison
        self.generate_comparison()
        
    def on_product_select(self, event):
        """Handles product selection in the Treeview to highlight the point in the PCA plot."""
        selected_item = self.tree.selection()
        if not selected_item:
            self.highlighted_product_index = -1
        else:
            # The iid is the index of the product
            self.highlighted_product_index = int(self.tree.focus())
        
        # Redraw visualizations to update highlight
        if self.results:
             self.create_visualizations()

    def calculate_elbow_method(self):
        """Calculates and displays the K-Means Elbow Method plot."""
        self.status_bar.config(text="Calculating K-Means inertia (Elbow Method)...")
        self.root.update()

        # Calculate inertia
        self.kmeans_k_range, self.kmeans_inertia = calculate_elbow(self.flat_matrices, max_k=10)
        
        # Clear elbow frame and draw figure
        for widget in self.elbow_frame.winfo_children():
            widget.destroy()

        fig, ax = plt.subplots(figsize=(6, 4), facecolor=COLORS['card'])
        ax.plot(self.kmeans_k_range, self.kmeans_inertia, marker='o', linestyle='--', color=COLORS['primary'])
        ax.set_title("K-Means Elbow Method", fontweight='bold')
        ax.set_xlabel("Number of Clusters (k)")
        ax.set_ylabel("Inertia (Sum of Squared Errors)")
        ax.grid(True, alpha=0.3)
        ax.axvline(self.kmeans_n_clusters.get(), color=COLORS['success'], linestyle='-', linewidth=2, label=f"Current k={self.kmeans_n_clusters.get()}")
        ax.legend(loc='upper right')
        
        # Embed the canvas
        canvas = FigureCanvasTkAgg(fig, master=self.elbow_frame)
        canvas.draw()
        canvas.get_tk_widget().pack(fill=tk.BOTH, expand=True)
        plt.close(fig)
        
        self.status_bar.config(text="✅ Elbow Method calculated. Check Model Diagnostics tab.")
    
    def create_radar_chart(self):
        """
        Creates the K-Means Cluster Profile Radar Chart.
        Adjusted size and font for better readability.
        """
        if self.results is None or self.results['kmeans']['model'] is None:
            for widget in self.radar_frame.winfo_children(): widget.destroy()
            ttk.Label(self.radar_frame, text="Run clustering to visualize cluster profiles.", background=COLORS['bg'], foreground=COLORS['text']).pack(pady=50)
            return

        # 1. Get inverse transformed cluster centers (unscaled, raw data)
        cluster_centers_scaled = self.results['kmeans']['model'].cluster_centers_
        n_clusters = self.results['kmeans']['n_clusters']
        
        if n_clusters == 0:
            for widget in self.radar_frame.winfo_children(): widget.destroy()
            ttk.Label(self.radar_frame, text="K-Means produced zero clusters.", background=COLORS['bg'], foreground=COLORS['text']).pack(pady=50)
            return

        centers_raw = self.scaler.inverse_transform(cluster_centers_scaled[:, :5]) 

        # 2. Normalize the raw centers for the radar chart (0 to 1 scale for visual comparison)
        raw_min = np.min(self.raw_data, axis=0)
        raw_max = np.max(self.raw_data, axis=0)
        
        normalized_centers = []
        for i in range(n_clusters):
            center = centers_raw[i]
            normalized = []
            
            # Price (Lower is better): max_price - actual / range
            price_range = raw_max[0] - raw_min[0]
            normalized.append((raw_max[0] - center[0]) / price_range if price_range != 0 else 0)

            # Shipping (Lower is better): max_ship - actual / range
            ship_range = raw_max[1] - raw_min[1]
            normalized.append((raw_max[1] - center[1]) / ship_range if ship_range != 0 else 0)

            # Delivery (Lower is better): max_delivery - actual / range
            delivery_range = raw_max[2] - raw_min[2]
            normalized.append((raw_max[2] - center[2]) / delivery_range if delivery_range != 0 else 0)
            
            # Rating (Higher is better): actual - min_rating / range
            rating_range = raw_max[3] - raw_min[3]
            normalized.append((center[3] - raw_min[3]) / rating_range if rating_range != 0 else 0)
            
            # Refund (Higher is better): actual - min_refund / range
            refund_range = raw_max[4] - raw_min[4]
            normalized.append((center[4] - raw_min[4]) / refund_range if refund_range != 0 else 0)
            
            normalized_centers.append(normalized)

        # 3. Plotting the Radar Chart 
        N = 5 # number of traits
        traits = ['Price (Lower=Better)', 'Shipping (Lower=Better)', 'Delivery (Lower=Better)', 'Rating (Higher=Better)', 'Refund (Higher=Better)']
        angles = [n / float(N) * 2 * pi for n in range(N)]
        angles += angles[:1]
        
        for widget in self.radar_frame.winfo_children(): widget.destroy()

        # ADJUSTMENT 1: Smaller Figure Size
        fig, ax = plt.subplots(figsize=(5, 5), subplot_kw=dict(polar=True), facecolor=COLORS['card'])
        ax.set_theta_offset(pi / 2)
        ax.set_theta_direction(-1)
        
        # Draw axes and labels
        ax.set_xticks(angles[:-1])
        # ADJUSTMENT 2: Smaller font size for axis labels
        ax.set_xticklabels(traits, color=COLORS['text'], size=8) 
        ax.set_yticks(np.linspace(0, 1, 6))
        # ADJUSTMENT 2: Smaller font size for tick labels
        ax.set_yticklabels([f'{val:.1f}' for val in np.linspace(0, 1, 6)], color=COLORS['secondary'], size=7) 
        ax.set_ylim(0, 1)

        # Plot each cluster
        cluster_colors = [COLORS['marker0'], COLORS['marker1'], COLORS['marker2']]
        for i in range(n_clusters):
            values = normalized_centers[i]
            values += values[:1]
            ax.plot(angles, values, linewidth=2, linestyle='solid', label=f'Cluster {i}', color=cluster_colors[i % 3])
            ax.fill(angles, values, color=cluster_colors[i % 3], alpha=0.25)
        
        # ADJUSTMENT 3: Adjusted legend position and size
        ax.legend(loc='lower right', bbox_to_anchor=(1.1, 0.0), fontsize=7, facecolor=COLORS['card'], framealpha=0.8) 
        ax.set_title("K-Means Cluster Profile Comparison", fontweight='bold', pad=20, fontsize=10)
        
        # Embed the canvas
        canvas = FigureCanvasTkAgg(fig, master=self.radar_frame)
        canvas.draw()
        canvas.get_tk_widget().pack(fill=tk.BOTH, expand=True)
        plt.close(fig)


    def create_visualizations(self):
        """Redraw all visualizations on the persistent canvas with highlighting and tooltips."""
        if self.results is None or self.main_fig is None: return
            
        # PCA projection
        pca = PCA(n_components=2)
        coords_2d = pca.fit_transform(self.flat_matrices)

        # Clear all axes
        for ax in self.axs.flat: ax.clear()

        ax1, ax2, ax3, ax4 = self.axs.flat

        # --- 1. K-Means PCA (ax1) ---
        kmeans_labels = self.results['kmeans']['labels']
        self.scatter_plot = ax1.scatter(coords_2d[:, 0], coords_2d[:, 1],
                              c=kmeans_labels,
                              cmap=VIBRANT_CMAP, s=80, alpha=0.7,
                              edgecolor='black', linewidth=0.5)
        ax1.set_title(f'K-Means Clusters (k={self.kmeans_n_clusters.get()})', pad=10, fontweight='bold', fontsize=12)
        ax1.set_xlabel('PC1')
        ax1.set_ylabel('PC2')
        ax1.grid(True, alpha=0.3)

        # Highlight selected point
        if self.highlighted_product_index != -1:
            i = self.highlighted_product_index
            # Remove previous highlight if it exists
            if self.highlight_point:
                 self.highlight_point.remove()
                 self.highlight_point = None
                 
            self.highlight_point = ax1.scatter(coords_2d[i, 0], coords_2d[i, 1],
                                              s=200, facecolors='none', edgecolors=COLORS['highlight'], linewidth=3, zorder=10)
            ax1.annotate(self.products[i], (coords_2d[i, 0], coords_2d[i, 1]), textcoords="offset points", xytext=(5,5), ha='center', color=COLORS['highlight'], fontweight='bold')

        # Tooltip setup (requires Matplotlib PickEvent)
        def on_pick(event):
            # Check if a scatter plot was picked
            if event.artist != self.scatter_plot: return
            
            # Find the index of the selected point
            ind = event.ind[0] 
            product_name = self.products[ind]
            cluster_id = kmeans_labels[ind]
            
            self.status_bar.config(text=f"Hover: {product_name} | K-Means C{cluster_id}")
            
        self.scatter_plot.set_picker(5) # Set tolerance for picking
        # Need to connect the event only once to the canvas
        if not hasattr(self, '_pick_event_connected'):
            self.main_fig.canvas.mpl_connect('pick_event', on_pick)
            self._pick_event_connected = True

        # --- 2. DBSCAN PCA (ax2) ---
        dbscan_labels = self.results['dbscan']['labels']
        unique_labels = set(dbscan_labels)
        dbscan_colors = {
            -1: COLORS['marker_noise'], 0: COLORS['marker0'],
            1: COLORS['marker1'], 2: COLORS['marker2'], 3: COLORS['primary']
        }
        for k in unique_labels:
            col = dbscan_colors.get(k, plt.cm.tab10(k % 10)) 
            marker = 'x' if k == -1 else 'o'
            size = 60 if k == -1 else 80
            class_member_mask = (dbscan_labels == k)
            xy = coords_2d[class_member_mask]
            ax2.scatter(xy[:, 0], xy[:, 1], c=[col], s=size, alpha=0.8,
                         marker=marker, edgecolor='black' if k != -1 else 'white', linewidth=0.5,
                         label=f'Cluster {k}' if k != -1 else f'Noise ({len(xy)})')

        ax2.set_title(f'DBSCAN Clusters ($\epsilon$={self.dbscan_eps.get():.1f}, MinPts={self.dbscan_min_samples.get()})', pad=10, fontweight='bold', fontsize=12)
        ax2.set_xlabel('PC1')
        ax2.set_ylabel('PC2')
        ax2.grid(True, alpha=0.3)
        ax2.legend(loc='best', fontsize=7, facecolor=COLORS['card'], framealpha=0.8)

        # --- 3. AP PCA (ax3) ---
        ap_labels = self.results['ap']['labels']
        ap_labels_unique = np.unique(ap_labels)
        num_colors = min(len(VIBRANT_CMAP.colors), len(ap_labels_unique))
        ap_cmap_slice = ListedColormap(VIBRANT_CMAP.colors[:max(1, num_colors)])

        scatter3 = ax3.scatter(coords_2d[:, 0], coords_2d[:, 1],
                              c=ap_labels,
                              cmap=ap_cmap_slice, s=80, alpha=0.7,
                              edgecolor='black', linewidth=0.5)
        ax3.set_title(f'Affinity Propagation (C={self.results["ap"]["n_clusters"]})', pad=10, fontweight='bold', fontsize=12)
        ax3.set_xlabel('PC1')
        ax3.set_ylabel('PC2')
        ax3.grid(True, alpha=0.3)

        # --- 4. Cluster size comparison (ax4) ---
        kmeans_counts = np.bincount(kmeans_labels)
        dbscan_labels_filtered = dbscan_labels[dbscan_labels != -1]
        dbscan_counts = np.bincount(dbscan_labels_filtered)
        ap_counts = np.bincount(ap_labels)

        max_len = max(len(kmeans_counts), len(dbscan_counts), len(ap_counts))
        x = np.arange(max_len)
        width = 0.25
        
        def pad_counts(arr, length): return np.pad(arr, (0, length - len(arr)), 'constant')

        bars1 = ax4.bar(x - width, pad_counts(kmeans_counts, max_len), width, label='K-Means', color=COLORS['marker0'], edgecolor='white', linewidth=1)
        bars2 = ax4.bar(x, pad_counts(dbscan_counts, max_len), width, label='DBSCAN (No Noise)', color=COLORS['marker1'], edgecolor='white', linewidth=1)
        bars3 = ax4.bar(x + width, pad_counts(ap_counts, max_len), width, label='AP', color=COLORS['marker2'], edgecolor='white', linewidth=1)

        ax4.set_title('Cluster Size Comparison', pad=10, fontweight='bold', fontsize=12)
        ax4.set_xlabel('Cluster ID')
        ax4.set_ylabel('Number of Products')
        ax4.grid(True, alpha=0.3)
        ax4.legend(loc='upper right', fontsize=8, facecolor=COLORS['card'], framealpha=0.8)
        ax4.set_xticks(x)
        ax4.set_xticklabels([f'C{i}' for i in x])
        max_count = max(kmeans_counts.max(), dbscan_counts.max(), ap_counts.max()) if max_len > 0 else 0
        ax4.set_ylim(0, max(max_count * 1.2, 10))

        for bar in [bars1, bars2, bars3]:
            ax4.bar_label(bar, padding=3, fontweight='bold', fontsize=8, color=COLORS['text'])

        self.main_fig.tight_layout(pad=3.0)
        self.canvas.draw() 

    def show_heatmap(self):
        """Show heatmap for selected product (Difference Matrix)"""
        product = self.product_var.get()
        if not product or self.product_matrices is None: return

        idx = self.products.index(product)
        matrix = self.product_matrices[idx] 
        raw_traits = self.raw_data[idx]

        vmax = np.max(self.product_matrices) 
        
        fig, ax = plt.subplots(figsize=(6, 5), facecolor=COLORS['card'])

        cmap = plt.cm.get_cmap('viridis')
        im = ax.imshow(matrix, cmap=cmap, interpolation='nearest', vmin=0, vmax=vmax)

        attribute_labels = ['Price', 'Shipping', 'Delivery', 'Rating', 'Refund']
        ax.set_xticks(np.arange(5))
        ax.set_yticks(np.arange(5))
        ax.set_xticklabels(attribute_labels, rotation=45, ha="right")
        ax.set_yticklabels(attribute_labels)
        ax.tick_params(top=False, bottom=True, labeltop=False, labelbottom=True)

        cbar = fig.colorbar(im, ax=ax)
        cbar.set_label('Scaled Attribute Difference ($\Delta$)', rotation=270, labelpad=15, color=COLORS['text'])

        # Highlight the key concept: The matrix itself
        ax.set_title(f'Difference Matrix - {product} \n(Source for 25D Feature Vector)', pad=10, fontweight='bold', fontsize=12)

        for i in range(5):
            for j in range(5):
                text_color = 'white' if matrix[i, j] > vmax / 2 else 'black'
                ax.text(j, i, f"{matrix[i, j]:.2f}", ha="center", va="center", color=text_color, fontsize=9)

        plt.tight_layout()

        for widget in self.heatmap_canvas_frame.winfo_children(): widget.destroy()

        canvas = FigureCanvasTkAgg(fig, master=self.heatmap_canvas_frame)
        canvas.draw()
        canvas.get_tk_widget().pack(fill=tk.BOTH, expand=True)
        plt.close(fig)

    def get_matrix_text(self, product_index):
        """Generates a formatted text representation of the difference matrix."""
        matrix = self.product_matrices[product_index]
        attribute_labels = ['Price', 'Ship', 'Deliv', 'Ratin', 'Refun']
        
        # Header row
        header = "|   | " + " | ".join(f"{lbl:^8}" for lbl in attribute_labels) + " |\n"
        separator = "|---|" + "".join(":---:|" for _ in attribute_labels) + "\n"
        
        matrix_str = header + separator
        
        # Data rows
        for i in range(5):
            # Using only 5 characters for row label to align with header width
            row_label = attribute_labels[i] 
            row = f"| {row_label:<3} |"
            for j in range(5):
                row += f" {matrix[i, j]:^8.2f} |"
            matrix_str += row + "\n"
            
        return matrix_str

    def generate_comparison(self):
        """Generate comparison text and summary table, including the Matrix Example."""
        if self.results is None: return

        self.comparison_text.delete(1.0, tk.END) 
        results = self.results
        
        def format_metric(value):
            return f"{value:.3f}" if value != -1 else "N/A (Req. >1 Cluster)"

        # Determine the best model based on Silhouette (max) and DB Score (min)
        metric_data = []
        for algo, res in results.items():
            metric_data.append({
                'algo': algo.upper(),
                'silhouette': res['silhouette'],
                'db_score': res['db_score'],
                'n_clusters': res['n_clusters'] if algo != 'dbscan' else res['n_clusters']
            })

        # Find best performing model
        best_silhouette_algo = max(metric_data, key=lambda x: x['silhouette'])
        
        # Only compare DB score for models with a valid DB score
        valid_db = [d for d in metric_data if d['db_score'] != -1]
        best_db_algo = min(valid_db, key=lambda x: x['db_score']) if valid_db else None

        
        # --- 1. FEATURE MATRIX EXAMPLE ---
        self.comparison_text.insert(tk.END, "1. ⚙️ Core Clustering Input: Feature Difference Matrix Example\n", 'title')
        self.comparison_text.insert(tk.END, f"{'-'*65}\n")
        
        example_product = self.products[0]
        self.comparison_text.insert(tk.END, f"The project clusters products based on the **relationships** between their scaled attributes, derived from a Difference Matrix. \nExample Matrix for **{example_product}**:\n\n")
        
        matrix_text = self.get_matrix_text(0) # Get the matrix for the first product
        self.comparison_text.insert(tk.END, matrix_text, 'subtitle') # Use subtitle tag for clear visual separation
        
        self.comparison_text.insert(tk.END, f"\nThis $5 \\times 5$ matrix is flattened into a **25-dimensional feature vector** for clustering.\n")
        self.comparison_text.insert(tk.END, f"{'-'*65}\n\n")

        # --- 2. PERFORMANCE METRICS ---
        comparison = f"""2. 📋 Performance Metrics:
{'-'*65}
| Algorithm | Clusters | Silhouette (Max is Best) | DB Score (Min is Best) | Time (ms) | Noise Points |
| :--- | :---: | :---: | :---: | :---: | :---: |
"""
        self.comparison_text.insert(tk.END, comparison, 'title')
        
        # Insert table rows
        for res in metric_data:
            algo = res['algo']
            time_val = results[algo.lower()]['time']
            noise_val = results[algo.lower()].get('noise', 'N/A')
            
            silhouette_str = format_metric(res['silhouette'])
            db_str = format_metric(res['db_score'])

            tags_s = 'best' if res['algo'] == best_silhouette_algo['algo'] else ''
            tags_db = 'best' if best_db_algo and res['algo'] == best_db_algo['algo'] else ''

            row = f"| {algo:<10} | {res['n_clusters']:^8} | {silhouette_str:^24} | {db_str:^22} | {time_val:^8.1f} | {noise_val:^12} |\n"
            
            # Insert and apply tags only to the score cells
            self.comparison_text.insert(tk.END, f"| {algo:<10} | {res['n_clusters']:^8} | ")
            self.comparison_text.insert(tk.END, f"{silhouette_str:^24}", tags_s)
            self.comparison_text.insert(tk.END, f" | ")
            self.comparison_text.insert(tk.END, f"{db_str:^22}", tags_db)
            self.comparison_text.insert(tk.END, f" | {time_val:^8.1f} | {noise_val:^12} |\n")


        self.comparison_text.insert(tk.END, f"{'-'*65}\n\n")

        # 3. K-Means Cluster Profiles Table (Adjusted Section Number)
        self.comparison_text.insert(tk.END, "3. 🧠 K-Means Cluster Profiles (Raw Data Averages):\n", 'title')
        self.comparison_text.insert(tk.END, f"{'-'*65}\n")
        
        # Calculate raw averages for K-Means clusters
        km_labels = results['kmeans']['labels']
        km_n_clusters = results['kmeans']['n_clusters']
        
        if km_n_clusters > 0:
            cluster_table = "| Cluster ID | Avg Price | Avg Shipping | Avg Delivery | Avg Rating | Avg Refund | Interpretation |\n| :---: | :---: | :---: | :---: | :---: | :---: | :---: |\n"
            self.comparison_text.insert(tk.END, cluster_table)
            
            for i in range(km_n_clusters):
                cluster_data = self.raw_data[km_labels == i]
                if cluster_data.size > 0:
                    avg_traits = np.mean(cluster_data, axis=0)
                    interpretation = self.interpret_cluster(self.raw_data, km_labels, i)
                    
                    row = f"| C{i:^8} | ${avg_traits[0]:^8.2f} | {avg_traits[1]:^12.1f} | {avg_traits[2]:^12.1f} | {avg_traits[3]:^10.1f} | {avg_traits[4]:^10.1f} | {interpretation:<14} |\n"
                    self.comparison_text.insert(tk.END, row)

        self.comparison_text.insert(tk.END, f"{'-'*65}\n\n")
        self.comparison_text.insert(tk.END, "4. 🏆 Final Summary:\n", 'title')
        self.comparison_text.insert(tk.END, "The best performing model in this run is often the one that maximizes the **Silhouette Score** and minimizes the **Davies-Bouldin Score**.\n\n")
        self.comparison_text.insert(tk.END, f"**Best Silhouette Score:** {best_silhouette_algo['algo']} ({format_metric(best_silhouette_algo['silhouette'])})\n", 'best')
        if best_db_algo:
             self.comparison_text.insert(tk.END, f"**Best DB Score:** {best_db_algo['algo']} ({format_metric(best_db_algo['db_score'])})\n\n", 'best')
        else:
             self.comparison_text.insert(tk.END, "**DB Score:** Could not be reliably calculated for comparison.\n\n")

    def interpret_cluster(self, raw_data_for_display, labels, cluster_id):
        """Interpret cluster based on average RAW data (Price, Rating, etc.)"""
        cluster_products = raw_data_for_display[labels == cluster_id]
        if len(cluster_products) == 0:
            return "Empty"

        avg_traits = np.mean(cluster_products, axis=0)
        
        price = avg_traits[0]
        rating = avg_traits[3]
        refund = avg_traits[4]

        if price < 250 and rating >= 90 and refund >= 85:
            return "⭐ Best Value"
        elif price > 700 and rating < 88:
            return "⚠️ High-End"
        elif 250 <= price <= 700 and rating >= 85:
            return "📊 Mid-Range"
        else:
            return "🔄 Mixed"

    def save_results(self):
        """Saves the final clustered results to a CSV file."""
        if self.results is None:
            messagebox.showwarning("Save Error", "Please run clustering before saving results.")
            return

        # Simplified pandas DataFrame creation
        data = {
            'Product': self.products,
            'Price': self.raw_data[:, 0],
            'Shipping': self.raw_data[:, 1],
            'Delivery': self.raw_data[:, 2],
            'Rating': self.raw_data[:, 3],
            'Refund': self.raw_data[:, 4],
            'KMeans_Cluster': self.results['kmeans']['labels'],
            'DBSCAN_Cluster': self.results['dbscan']['labels'],
            'AP_Cluster': self.results['ap']['labels']
        }
        df = pd.DataFrame(data)
        
        try:
            filename = 'PriceBe_Clustering_Results.csv'
            df.to_csv(filename, index=False)
            messagebox.showinfo("Save Success", f"Results saved to {filename}")
        except Exception as e:
            messagebox.showerror("Save Error", f"Failed to save file: {e}")


if __name__ == '__main__':
    root = tk.Tk()
    app = PriceBeApp(root)
    root.mainloop()