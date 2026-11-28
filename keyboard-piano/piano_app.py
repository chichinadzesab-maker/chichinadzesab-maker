import pygame
import os
import sys
import threading
from pynput import keyboard
import pystray
from PIL import Image, ImageDraw

# ─── CONFIG ───────────────────────────────────────────────────────────────────
# This works both when running as a script AND as a bundled EXE
def get_sounds_dir():
    if getattr(sys, 'frozen', False):
        # Running as EXE — sounds are bundled next to the executable
        base = sys._MEIPASS
    else:
        # Running as plain Python script
        base = os.path.dirname(os.path.abspath(__file__))
    return os.path.join(base, 'sounds')

SOUNDS_DIR = get_sounds_dir()

# ─── KEY → NOTE MAPPING ───────────────────────────────────────────────────────
KEY_NOTE_MAP = {
    'z': 'c3', 'x': 'd3', 'c': 'e3', 'v': 'f3',
    'b': 'g3', 'n': 'a3', 'm': 'b3',
    'a': 'c4', 's': 'd4', 'd': 'e4', 'f': 'f4',
    'g': 'g4', 'h': 'a4', 'j': 'b4',
    'q': 'c5', 'w': 'd5', 'e': 'e5', 'r': 'f5',
    't': 'g5', 'y': 'a5', 'u': 'b5', 'i': 'c6',
}

# ─── STATE ────────────────────────────────────────────────────────────────────
piano_active = False
pressed_keys = set()
sounds = {}
hotkey_keys = set()
toggle_cooldown = False
tray_icon = None

# ─── CREATE TRAY ICON IMAGE ───────────────────────────────────────────────────
def make_icon(active=False):
    img = Image.new('RGB', (64, 64), color=(30, 30, 30))
    draw = ImageDraw.Draw(img)
    key_w = 10
    key_h = 40
    start_x = 4
    gap = 2
    for i in range(5):
        x = start_x + i * (key_w + gap)
        draw.rectangle([x, 12, x + key_w, 12 + key_h], fill=(255, 255, 255))
    black_positions = [9, 21, 45, 57]
    for x in black_positions:
        draw.rectangle([x, 12, x + 7, 12 + 24], fill=(20, 20, 20))
    dot_color = (50, 220, 50) if active else (220, 50, 50)
    draw.ellipse([46, 46, 60, 60], fill=dot_color)
    return img

# ─── LOAD SOUNDS ──────────────────────────────────────────────────────────────
def load_sounds():
    note_to_file = {}
    for filename in os.listdir(SOUNDS_DIR):
        if filename.endswith('.ogg'):
            parts = filename.replace('.ogg', '').split('__')
            if len(parts) >= 3:
                note = parts[2].lower()
                if note not in note_to_file:
                    note_to_file[note] = os.path.join(SOUNDS_DIR, filename)

    loaded = {}
    for key, note in KEY_NOTE_MAP.items():
        if note in note_to_file:
            try:
                loaded[key] = pygame.mixer.Sound(note_to_file[note])
                loaded[key].set_volume(0.8)
            except Exception as e:
                print(f"Could not load {note}: {e}")
    return loaded

# ─── NORMALISE KEY NAME ───────────────────────────────────────────────────────
def get_key_name(key):
    try:
        return key.char.lower()
    except AttributeError:
        if key in (keyboard.Key.ctrl_l, keyboard.Key.ctrl_r):
            return 'ctrl'
        if key in (keyboard.Key.shift, keyboard.Key.shift_l, keyboard.Key.shift_r):
            return 'shift'
        return str(key).replace('Key.', '')

# ─── TOGGLE PIANO ─────────────────────────────────────────────────────────────
def toggle_piano():
    global piano_active, toggle_cooldown
    piano_active = not piano_active
    pressed_keys.clear()
    if tray_icon:
        tray_icon.icon = make_icon(piano_active)
        tray_icon.title = "Piano Mode: ON  (Ctrl+Shift+P)" if piano_active else "Piano Mode: OFF  (Ctrl+Shift+P)"

# ─── KEYBOARD CALLBACKS ───────────────────────────────────────────────────────
def on_press(key):
    global toggle_cooldown

    key_name = get_key_name(key)
    hotkey_keys.add(key_name)

    # Ctrl + Shift + P toggle
    if {'ctrl', 'shift', 'p'}.issubset(hotkey_keys) and not toggle_cooldown:
        toggle_cooldown = True
        toggle_piano()
        def reset_cooldown():
            global toggle_cooldown
            toggle_cooldown = False
        threading.Timer(0.5, reset_cooldown).start()
        return

    # Block notes if modifier keys held
    if 'ctrl' in hotkey_keys or 'shift' in hotkey_keys:
        return

    # Play note
    if piano_active and key_name not in pressed_keys:
        pressed_keys.add(key_name)
        if key_name in sounds:
            sounds[key_name].play()

def on_release(key):
    key_name = get_key_name(key)
    hotkey_keys.discard(key_name)
    pressed_keys.discard(key_name)

# ─── KEYBOARD LISTENER THREAD ─────────────────────────────────────────────────
def run_keyboard_listener():
    with keyboard.Listener(on_press=on_press, on_release=on_release) as listener:
        listener.join()

# ─── TRAY MENU ACTIONS ────────────────────────────────────────────────────────
def tray_toggle(icon, item):
    toggle_piano()

def tray_quit(icon, item):
    icon.stop()
    os._exit(0)

# ─── MAIN ─────────────────────────────────────────────────────────────────────
def main():
    global sounds, tray_icon

    pygame.mixer.init(frequency=44100, size=-16, channels=2, buffer=512)
    pygame.mixer.set_num_channels(32)

    sounds = load_sounds()

    kb_thread = threading.Thread(target=run_keyboard_listener, daemon=True)
    kb_thread.start()

    menu = pystray.Menu(
        pystray.MenuItem("Toggle Piano Mode", tray_toggle),
        pystray.MenuItem("Quit", tray_quit),
    )
    tray_icon = pystray.Icon(
        "KeyboardPiano",
        make_icon(False),
        "Piano Mode: OFF  (Ctrl+Shift+P)",
        menu
    )
    tray_icon.run()

    pygame.mixer.quit()

if __name__ == "__main__":
    main()