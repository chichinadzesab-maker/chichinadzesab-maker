import streamlit as st
import numpy as np
import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d import Axes3D
import seaborn as sns
from sklearn.cluster import DBSCAN, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score, davies_bouldin_score
from sklearn.preprocessing import StandardScaler
from collections import Counter
import warnings
import pandas as pd

# Set up environment settings outside of the functions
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

# --- STATE INITIALIZATION ---

@st.cache_data(show_spinner="Initializing Data and Scaler...")
def initialize_data():
    players, names, true_archetypes = FootballData.get_initial_dataset()
    scaler = StandardScaler()
    scaled_players = scaler.fit_transform(players)
    return players, names, true_archetypes, scaler, scaled_players

# --- CLUSTERING FUNCTION ---

@st.cache_data(show_spinner="Running Clustering Algorithms...")
def run_clustering(data_to_cluster):
    
    # Use sklearn KMeans (k-means++)
    kmeans = KMeans(n_clusters=4, random_state=42, n_init='auto') 
    kmeans.fit(data_to_cluster)
    
    # DBSCAN (eps adjusted for scaled data)
    dbscan_labels, dbscan_model = apply_dbscan_manhattan(
        data_to_cluster, 
        eps=2.0, 
        min_samples=3
    )
    
    # K-Means Metrics
    kmeans_labels = kmeans.labels_
    if len(set(kmeans_labels)) > 1:
        kmeans_silhouette = silhouette_score(data_to_cluster, kmeans_labels)
        kmeans_db = davies_bouldin_score(data_to_cluster, kmeans_labels)
        kmeans_inertia = kmeans.inertia_
        kmeans_n_iter = kmeans.n_iter_
    else:
        kmeans_silhouette = 0
        kmeans_db = 0
        kmeans_inertia = 0
        kmeans_n_iter = 0
    
    # DBSCAN Metrics (Must use the subset of data that is not noise, mask != -1)
    mask = dbscan_labels != -1
    dbscan_labels_clusters = dbscan_labels[mask]
    
    if len(set(dbscan_labels_clusters)) > 1:
        dbscan_silhouette = silhouette_score(data_to_cluster[mask], dbscan_labels_clusters)
        dbscan_db = davies_bouldin_score(data_to_cluster[mask], dbscan_labels_clusters)
    else:
        dbscan_silhouette = 0
        dbscan_db = 0
    
    return kmeans, dbscan_labels, {
        'kmeans_silhouette': kmeans_silhouette,
        'kmeans_db': kmeans_db,
        'kmeans_inertia': kmeans_inertia,
        'kmeans_n_iter': kmeans_n_iter,
        'dbscan_silhouette': dbscan_silhouette,
        'dbscan_db': dbscan_db
    }

# --- DATA AGGREGATION ---

def get_current_data_and_labels():
    """Helper to get the current combined data, scaled data, and names."""
    
    if 'custom_players' not in st.session_state:
        st.session_state.custom_players = []
        st.session_state.custom_names = []
    
    initial_players, initial_names, _, scaler, _ = initialize_data()
    
    if st.session_state.custom_players:
        all_players_unscaled = np.vstack([initial_players, np.array(st.session_state.custom_players)])
    else:
        all_players_unscaled = initial_players
    
    # IMPORTANT: Always use the scaler fitted on the initial data to transform current data.
    all_players_scaled = scaler.transform(all_players_unscaled) 
    all_names = initial_names + st.session_state.custom_names
    
    return all_players_unscaled, all_players_scaled, all_names

# --- STREAMLIT UI FUNCTIONS (REPLACEMENT FOR TKINTER) ---

def show_player_card(name, attrs, archetype, aura):
    """Displays the player card in a Streamlit expander/popover."""
    
    emoji = FootballData.ARCHETYPES[archetype]['emoji']
    color = FootballData.ARCHETYPES[archetype]['color']
    
    with st.expander(f"✨ **{name.upper()} - {emoji} {archetype}** (Aura: {aura})", expanded=True):
        st.markdown(
            f"""
            <div style="background-color: {color}; color: black; padding: 5px; border-radius: 5px; text-align: center; font-weight: bold;">
                <h4 style="margin: 0;">{emoji} {archetype.upper()} {emoji}</h4>
            </div>
            """, 
            unsafe_allow_html=True
        )
        
        # Aura Bar (Simplified for Streamlit)
        aura_bar_color = '#ffd700' if aura >= 90 else ('#00ff88' if aura >= 75 else ('#00d4ff' if aura >= 60 else '#888888'))
        st.progress(aura / 100, text=f"**Aura: {aura}**")
        
        # Stats Table
        attr_df = pd.DataFrame({
            'Attribute': FootballData.ATTRIBUTES,
            'Value': attrs
        }).set_index('Attribute')
        
        st.dataframe(attr_df, use_container_width=True, hide_index=False,
                     column_config={
                         "Value": st.column_config.ProgressColumn(
                             "Value",
                             help="Player attribute rating (0-100)",
                             format="%d",
                             min_value=0,
                             max_value=100,
                         ),
                     })
        
        # Role Recommendation (Reused logic)
        def get_role_recommendation(archetype, attrs):
            if archetype == "SAFE HANDS":
                return "🧤 **GOALKEEPER**: Elite shot-stopping and defensive positioning. Best suited for traditional goalkeeper role."
            elif archetype == "THE WALL":
                return "🗿 **DEFENDER**: Exceptional defensive and physical attributes. Perfect for center-back or defensive midfielder."
            elif archetype == "THE MAGICIAN":
                return "🎪 **MIDFIELDER**: Outstanding dribbling and passing. Ideal for creative playmaker or winger role."
            elif archetype == "GOAL MACHINE":
                return "⚽ **STRIKER**: Elite finishing and pace. Natural striker or forward position recommended."
            else:
                return "⚙️ **VERSATILE**: Balanced attributes. Can adapt to multiple positions based on team needs."
        
        st.info(get_role_recommendation(archetype, attrs))

def create_player_creator():
    st.sidebar.markdown("## 🎮 CREATE PLAYER")
    
    if 'player_name' not in st.session_state:
        st.session_state.player_name = "Custom Player"
    
    player_name = st.sidebar.text_input("Name:", value=st.session_state.player_name, key='name_input')
    st.session_state.player_name = player_name
    
    st.sidebar.markdown("---")
    
    player_attrs = {}
    for attr in FootballData.ATTRIBUTES:
        # Use a unique key for each slider
        player_attrs[attr] = st.sidebar.slider(
            f"**{attr}**", 
            min_value=0, 
            max_value=100, 
            value=50,
            key=f'slider_{attr}'
        )
    
    st.sidebar.markdown("---")

    col1, col2 = st.sidebar.columns(2)
    
    with col1:
        if st.sidebar.button("⚽ **CREATE PLAYER**", type="primary", use_container_width=True):
            
            # Get the attribute values
            attrs = [player_attrs[attr] for attr in FootballData.ATTRIBUTES]
            name = player_name.strip() or f"Player {len(st.session_state.custom_players) + 1}"
            
            # Check for duplicate name
            if name in st.session_state.custom_names:
                st.sidebar.error(f"Player '{name}' already exists. Please choose another name.")
                return

            # Append to session state
            st.session_state.custom_players.append(attrs)
            st.session_state.custom_names.append(name)
            
            # Calculate and show card
            archetype, _ = FootballData.assign_archetype(attrs)
            aura = FootballData.calculate_aura(attrs)
            
            st.toast(f"✅ Player **{name}** ({archetype}, Aura: {aura}) created and added to dataset!", icon="⚽")
            
            # Trigger the player card display
            st.session_state.latest_player_card = (name, attrs, archetype, aura)
            
            # Reset player name and sliders for next creation
            st.session_state.player_name = "Custom Player"
            for attr in FootballData.ATTRIBUTES:
                 st.session_state[f'slider_{attr}'] = 50
            
            st.rerun() # Rerun to update the main data and visualization
    
    with col2:
        if st.sidebar.button("🔄 **RESET**", use_container_width=True):
            st.session_state.player_name = "Custom Player"
            for attr in FootballData.ATTRIBUTES:
                 st.session_state[f'slider_{attr}'] = 50
            st.session_state.custom_players = []
            st.session_state.custom_names = []
            st.rerun()

def create_dashboard_view(all_players_scaled, all_names, kmeans, dbscan_labels, metrics):
    st.subheader("📊 Clustering Dashboard")

    # --- Use scaled data for PCA ---
    try:
        pca = PCA(n_components=2, random_state=42)
        coords_2d = pca.fit_transform(all_players_scaled)
    except ValueError as e:
        st.error(f"Cannot perform PCA: {e}")
        return

    col1, col2 = st.columns(2)
    
    # Col 1: K-Means Plot
    with col1:
        fig1, ax1 = plt.subplots(figsize=(6, 4), dpi= st.session_state.plot_dpi)
        scatter1 = ax1.scatter(coords_2d[:, 0], coords_2d[:, 1],
                                c=kmeans.labels_, cmap='viridis', s=80,
                                alpha=0.7, edgecolors='black', linewidths=0.8)
        ax1.set_title('K-Means (Euclidean, Scaled)', fontsize=12, fontweight='bold', pad=10)
        ax1.set_xlabel('PC1', fontsize=10, fontweight='bold')
        ax1.set_ylabel('PC2', fontsize=10, fontweight='bold')
        ax1.grid(alpha=0.3, linewidth=0.5)
        fig1.colorbar(scatter1, ax=ax1, label='Cluster Index')
        
        # Annotate custom players
        num_base_players = len(FootballData.STAR_PLAYERS)
        for i in range(len(all_names)):
            if i >= num_base_players:
                 ax1.annotate(all_names[i].split()[0], (coords_2d[i, 0], coords_2d[i, 1]),
                             fontsize=8, alpha=0.9, fontweight='bold', color='purple')
        
        st.pyplot(fig1)

    # Col 2: DBSCAN Plot
    with col2:
        fig2, ax2 = plt.subplots(figsize=(6, 4), dpi= st.session_state.plot_dpi)
        mask_noise = dbscan_labels == -1
        mask_clusters = dbscan_labels != -1
        
        if np.any(mask_clusters):
            scatter2 = ax2.scatter(coords_2d[mask_clusters, 0], coords_2d[mask_clusters, 1],
                                    c=dbscan_labels[mask_clusters], cmap='plasma', s=80,
                                    alpha=0.7, edgecolors='black', linewidths=0.8)
            fig2.colorbar(scatter2, ax=ax2, label='Cluster Index')
        
        if np.any(mask_noise):
            ax2.scatter(coords_2d[mask_noise, 0], coords_2d[mask_noise, 1],
                        c='red', s=120, marker='x', linewidths=2,
                        label='Noise', alpha=0.9)
            ax2.legend(fontsize=8)
            
        ax2.set_title('DBSCAN (Manhattan, Scaled)', fontsize=12, fontweight='bold', pad=10)
        ax2.set_xlabel('PC1', fontsize=10, fontweight='bold')
        ax2.set_ylabel('PC2', fontsize=10, fontweight='bold')
        ax2.grid(alpha=0.3, linewidth=0.5)
        
        st.pyplot(fig2)

    st.markdown("---")
    
    col3, col4, col5 = st.columns(3)
    
    # Col 3: Cluster Sizes
    with col3:
        fig3, ax3 = plt.subplots(figsize=(4, 3), dpi= st.session_state.plot_dpi)
        kmeans_counts = Counter(kmeans.labels_)
        dbscan_counts = Counter([l for l in dbscan_labels if l != -1])
        
        kmeans_indices = sorted(list(kmeans_counts.keys()))
        dbscan_indices = sorted(list(dbscan_counts.keys()))
        all_indices = sorted(list(set(kmeans_indices + dbscan_indices)))
        
        x = np.arange(len(all_indices))
        width = 0.35
        
        kmeans_data = [kmeans_counts.get(i, 0) for i in all_indices]
        dbscan_data = [dbscan_counts.get(i, 0) for i in all_indices]
        
        ax3.bar(x - width/2, kmeans_data, width, label='K-Means', color='skyblue', edgecolor='black', linewidth=0.8)
        ax3.bar(x + width/2, dbscan_data, width, label='DBSCAN', color='lightcoral', edgecolor='black', linewidth=0.8)
        
        ax3.set_title('Cluster Sizes', fontsize=10, fontweight='bold', pad=6)
        ax3.set_xlabel('Cluster Index', fontsize=8, fontweight='bold')
        ax3.set_ylabel('Count', fontsize=8, fontweight='bold')
        ax3.legend(fontsize=7)
        ax3.set_xticks(x)
        ax3.set_xticklabels([str(i) for i in all_indices], fontsize=7)
        st.pyplot(fig3)

    # Col 4: Metrics
    with col4:
        fig4, ax4 = plt.subplots(figsize=(4, 3), dpi= st.session_state.plot_dpi)
        metrics_names = ['Silhouette', 'Davies-B']
        kmeans_vals = [metrics['kmeans_silhouette'], metrics['kmeans_db']]
        dbscan_vals = [metrics['dbscan_silhouette'], metrics['dbscan_db']]
        
        x_pos = np.arange(len(metrics_names))
        ax4.bar(x_pos - width/2, kmeans_vals, width, label='K-Means',
                color='#3498db', edgecolor='black', linewidth=0.8)
        ax4.bar(x_pos + width/2, dbscan_vals, width, label='DBSCAN',
                color='#e74c3c', edgecolor='black', linewidth=0.8)
        ax4.set_title('Metrics', fontsize=10, fontweight='bold', pad=6)
        ax4.set_xticks(x_pos)
        ax4.set_xticklabels(metrics_names, fontsize=8)
        ax4.legend(fontsize=7)
        ax4.grid(axis='y', alpha=0.3, linewidth=0.5)
        st.pyplot(fig4)

    # Col 5: Summary
    with col5:
        st.markdown("### 📝 Summary")
        info_text = f"""
        **K-MEANS (Euclidean):**
        - Clusters: {len(set(kmeans.labels_))}
        - Inertia: {metrics['kmeans_inertia']:.1f}
        - Silhouette: {metrics['kmeans_silhouette']:.3f}
        
        **DBSCAN (Manhattan):**
        - Clusters: {len(set(l for l in dbscan_labels if l!=-1))}
        - Noise Points: {sum(dbscan_labels==-1)}
        - Silhouette: {metrics['dbscan_silhouette']:.3f}
        
        **DATASET:**
        - Total Players: {len(all_names)}
        - Custom Players: {len(st.session_state.custom_players)}
        """
        st.markdown(info_text)

def create_3d_cluster_view(all_players_scaled, all_names, kmeans, dbscan_labels):
    st.subheader("🎯 3D Cluster Visualization (PCA to 3 Components)")
    
    col1, col2 = st.columns(2)
    
    try:
        pca = PCA(n_components=3, random_state=42)
        coords_3d = pca.fit_transform(all_players_scaled)
    except ValueError as e:
        st.error(f"Cannot perform 3D PCA: {e}")
        return
    
    # Plot 1: K-Means 3D
    with col1:
        fig1 = plt.figure(figsize=(6, 5), dpi=st.session_state.plot_dpi)
        ax1 = fig1.add_subplot(projection='3d')
        
        scatter1 = ax1.scatter(coords_3d[:, 0], coords_3d[:, 1], coords_3d[:, 2],
                                c=kmeans.labels_, cmap='viridis', s=100,
                                alpha=0.7, edgecolors='black', linewidths=0.8)
        
        # Centroids transformation 
        centroids_scaled = kmeans.cluster_centers_
        centroids_3d = pca.transform(centroids_scaled)
        
        ax1.scatter(centroids_3d[:, 0], centroids_3d[:, 1], centroids_3d[:, 2],
                    c='red', s=250, marker='*', edgecolors='black', linewidths=1.5,
                    label='Centroids')
        
        ax1.set_title('K-Means 3D (Euclidean)', fontsize=12, fontweight='bold', pad=10)
        ax1.set_xlabel('PC1', fontsize=10, fontweight='bold')
        ax1.set_ylabel('PC2', fontsize=10, fontweight='bold')
        ax1.set_zlabel('PC3', fontsize=10, fontweight='bold')
        ax1.legend(fontsize=8)
        
        st.pyplot(fig1)

    # Plot 2: DBSCAN 3D
    with col2:
        fig2 = plt.figure(figsize=(6, 5), dpi=st.session_state.plot_dpi)
        ax2 = fig2.add_subplot(projection='3d')
        
        mask_noise = dbscan_labels == -1
        mask_clusters = dbscan_labels != -1

        if np.any(mask_clusters):
            scatter2 = ax2.scatter(coords_3d[mask_clusters, 0], coords_3d[mask_clusters, 1], coords_3d[mask_clusters, 2],
                                    c=dbscan_labels[mask_clusters], cmap='plasma', s=100,
                                    alpha=0.7, edgecolors='black', linewidths=0.8)
        
        if np.any(mask_noise):
            ax2.scatter(coords_3d[mask_noise, 0], coords_3d[mask_noise, 1], coords_3d[mask_noise, 2],
                        c='red', s=150, marker='x', linewidths=2,
                        label='Noise', alpha=0.9)
            ax2.legend(fontsize=8)
            
        ax2.set_title('DBSCAN 3D (Manhattan)', fontsize=12, fontweight='bold', pad=10)
        ax2.set_xlabel('PC1', fontsize=10, fontweight='bold')
        ax2.set_ylabel('PC2', fontsize=10, fontweight='bold')
        ax2.set_zlabel('PC3', fontsize=10, fontweight='bold')
        
        st.pyplot(fig2)

def create_comparison_view(all_players_unscaled, all_names, kmeans):
    st.subheader("📈 Cluster Attribute Comparison")
    
    num_clusters = len(set(kmeans.labels_))
    
    if num_clusters < 2:
        st.info("Not enough clusters for comparison. Create more custom players or check clustering results.")
        return

    # Calculate average attributes for each cluster (using unscaled data)
    cluster_means = []
    cluster_names = []
    
    for i in range(num_clusters):
        mask = kmeans.labels_ == i
        if np.any(mask):
            mean_attrs = np.mean(all_players_unscaled[mask], axis=0)
            cluster_means.append(mean_attrs)
            
            # Find the closest player name to the cluster center (Representative)
            distances = np.linalg.norm(all_players_unscaled[mask] - mean_attrs, axis=1)
            closest_player_index_in_mask = np.argmin(distances)
            
            # Need to map the mask index back to the full dataset index
            full_dataset_indices = np.where(mask)[0]
            closest_player_index = full_dataset_indices[closest_player_index_in_mask]
            
            representative_name = all_names[closest_player_index]
            cluster_names.append(f"C{i} ({representative_name.split()[0]})")
        
    st.markdown("### Average Attribute Scores by K-Means Cluster")
    
    # Radar Chart
    fig, ax = plt.subplots(figsize=(6, 6), subplot_kw=dict(polar=True), dpi=st.session_state.plot_dpi)
    
    angles = np.linspace(0, 2 * np.pi, len(FootballData.ATTRIBUTES), endpoint=False)
    angles = np.concatenate((angles, [angles[0]]))
    
    # Cycle through the default color palette
    colors = plt.cm.get_cmap('tab10', 10) 
    
    for i, mean_attrs in enumerate(cluster_means):
        stats = np.concatenate((mean_attrs, [mean_attrs[0]]))
        ax.plot(angles, stats, 'o-', linewidth=2, label=cluster_names[i], color=colors(i))
        ax.fill(angles, stats, color=colors(i), alpha=0.25)
        
    ax.set_thetagrids(angles[:-1] * 180 / np.pi, FootballData.ATTRIBUTES)
    ax.set_ylim(0, 100)
    ax.set_rlabel_position(0)
    ax.tick_params(colors='gray')
    ax.spines['polar'].set_color('gray')
    ax.set_title('Cluster Attribute Profile (Radar Chart)', size=14, y=1.05)
    ax.legend(loc='upper right', bbox_to_anchor=(0.1, 0.1), fontsize=8)
    
    st.pyplot(fig)

def create_archetype_view(all_players_unscaled, all_names):
    st.subheader("🎨 Archetype Distribution")
    
    # Recalculate all archetypes for all players (including custom ones)
    all_archetypes = []
    for attrs in all_players_unscaled:
        archetype, _ = FootballData.assign_archetype(attrs)
        all_archetypes.append(archetype)

    archetype_counts = Counter(all_archetypes)
    archetype_names = list(archetype_counts.keys())
    archetype_values = list(archetype_counts.values())

    # Pie Chart
    fig, ax = plt.subplots(figsize=(6, 6), dpi=st.session_state.plot_dpi)
    
    colors = [FootballData.ARCHETYPES[a]['color'] for a in archetype_names]
    
    def func(pct, allvals):
        absolute = int(np.round(pct/100.*np.sum(allvals)))
        return f"{absolute}\n({pct:.1f}%)"

    wedges, texts, autotexts = ax.pie(archetype_values, autopct=lambda pct: func(pct, archetype_values),
                                      wedgeprops=dict(width=0.4), startangle=-40, colors=colors)
    
    ax.legend(wedges, archetype_names, title="Archetypes", loc="center left", bbox_to_anchor=(1, 0, 0.5, 1), fontsize=10)
    ax.set_title("Distribution of Player Archetypes", size=14)
    plt.setp(autotexts, size=10, weight="bold", color="white")
    
    st.pyplot(fig)
    
    st.markdown("---")
    
    # Archetype Details Table
    st.markdown("### Archetype Signature Attributes")
    
    archetype_df = pd.DataFrame(
        [
            {
                "Archetype": f"{data['emoji']} **{name}**",
                "High Attributes (High Value is Good)": ", ".join(data['high']),
                "Low Attributes (Low Value is Good)": ", ".join(data['low']),
                "Color": f"<div style='background-color:{data['color']}; width:20px; height:20px; border-radius:50%;'></div>"
            }
            for name, data in FootballData.ARCHETYPES.items()
        ]
    )
    
    st.dataframe(
        archetype_df,
        use_container_width=True,
        hide_index=True,
        column_config={
            "Color": st.column_config.MarkdownColumn(
                "Color",
                width="small",
            )
        }
    )

def main():
    st.set_page_config(layout="wide", page_title="AI Football Scout", page_icon="⚽")
    st.title("⚽ AI FOOTBALL SCOUT - Player Clustering System")
    
    # Initialize session state for custom players, which won't be cleared by @st.cache_data
    if 'custom_players' not in st.session_state:
        st.session_state.custom_players = []
        st.session_state.custom_names = []
    if 'latest_player_card' not in st.session_state:
        st.session_state.latest_player_card = None
    if 'active_view' not in st.session_state:
        st.session_state.active_view = 0
    if 'plot_dpi' not in st.session_state:
        st.session_state.plot_dpi = 100 # Default DPI for Matplotlib figures

    # 1. Setup Player Creator Sidebar
    create_player_creator()
    
    # 2. Get the current combined data and run clustering
    all_players_unscaled, all_players_scaled, all_names = get_current_data_and_labels()
    kmeans, dbscan_labels, metrics = run_clustering(all_players_scaled)
    
    # 3. Display Latest Player Card if available
    if st.session_state.latest_player_card:
        name, attrs, archetype, aura = st.session_state.latest_player_card
        st.sidebar.markdown("---")
        st.sidebar.markdown("### New Player Stats")
        show_player_card(name, attrs, archetype, aura)
        # Clear the latest card flag to prevent re-display on simple rerun
        # st.session_state.latest_player_card = None # Keep for persistent viewing
    
    # 4. Main Visualization Area
    st.markdown("---")
    
    view_names = ["📊 Dashboard", "🎯 3D Clusters", "📈 Comparison", "🎨 Archetypes"]
    view_index = st.radio("Select View", view_names, index=st.session_state.active_view, horizontal=True)
    st.session_state.active_view = view_names.index(view_index)
    
    st.markdown("---")
    
    # Display the selected view
    if view_index == view_names[0]:
        create_dashboard_view(all_players_scaled, all_names, kmeans, dbscan_labels, metrics)
    elif view_index == view_names[1]:
        create_3d_cluster_view(all_players_scaled, all_names, kmeans, dbscan_labels)
    elif view_index == view_names[2]:
        create_comparison_view(all_players_unscaled, all_names, kmeans)
    elif view_index == view_names[3]:
        create_archetype_view(all_players_unscaled, all_names)

    # Status in the footer (replacement for Tkinter status bar)
    total_players = len(all_players_unscaled)
    kmeans_clusters = len(set(kmeans.labels_))
    dbscan_clusters = len(set(l for l in dbscan_labels if l!=-1))
    dbscan_noise = sum(dbscan_labels==-1)
    
    st.sidebar.markdown("---")
    st.sidebar.caption(
        f"**📊 {total_players} total players** | K-Means: {kmeans_clusters} clusters | DBSCAN: {dbscan_clusters} clusters, {dbscan_noise} noise"
    )

if __name__ == "__main__":
    main()