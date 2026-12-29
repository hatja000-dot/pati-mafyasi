"""
HavPoly — Köpek Temalı Monopoly sabitleri:
40 karelik tam klasik Monopoly tahtası, 8 köpek avatarı,
16 Hav Şans kartı ve 16 Kemik Sandığı kartı.
"""

from __future__ import annotations

from typing import Any

MIN_PLAYERS = 2
MAX_PLAYERS = 6
DEFAULT_STARTING_CASH = 1500
GO_SALARY = 200
JAIL_INDEX = 10
GO_TO_JAIL_INDEX = 30
FREE_PARKING_INDEX = 20
JAIL_BAIL = 50
MAX_JAIL_TURNS = 3

# 8 Bespoke Dog Avatars for HavPoly
DOG_AVATARS: list[dict[str, str]] = [
    {
        "id": "kaptan_golden",
        "name": "Kaptan Golden",
        "title": "Altın Retriever Kaptanı",
        "color": "#e6a832",
        "accent": "#ffd97d",
    },
    {
        "id": "baron_husky",
        "name": "Baron Husky",
        "title": "Mavi Gözlü Kuzey Lordu",
        "color": "#5dade2",
        "accent": "#aed6f1",
    },
    {
        "id": "pasa_kangal",
        "name": "Paşa Kangal",
        "title": "Anadolu Emlak Kralı",
        "color": "#c89b6e",
        "accent": "#f0d4b2",
    },
    {
        "id": "kontes_poodle",
        "name": "Kontes Poodle",
        "title": "Kıvırcık Sosyete Yıldızı",
        "color": "#e884b6",
        "accent": "#fad2e6",
    },
    {
        "id": "dedektif_pug",
        "name": "Dedektif Pug",
        "title": "Kira Müfettişi",
        "color": "#bfa07a",
        "accent": "#f5e3c8",
    },
    {
        "id": "samuray_shiba",
        "name": "Samuray Shiba",
        "title": "Kırmızı Bandanalı Tüccar",
        "color": "#e07a38",
        "accent": "#f9c095",
    },
    {
        "id": "lord_bulldog",
        "name": "Lord Bulldog",
        "title": "Monoküllü Bankacı",
        "color": "#8d6e63",
        "accent": "#d7ccc8",
    },
    {
        "id": "roket_corgi",
        "name": "Roket Corgi",
        "title": "Güneş Gözlüklü Yatırımcı",
        "color": "#d4843e",
        "accent": "#ffe0b2",
    },
]

# Color group metadata
COLOR_GROUPS: dict[str, dict[str, Any]] = {
    "brown": {"name": "Kahverengi", "hex": "#8b5a2b", "house_cost": 50, "size": 2},
    "lightblue": {"name": "Açık Mavi", "hex": "#5bc0eb", "house_cost": 50, "size": 3},
    "pink": {"name": "Pembe", "hex": "#e056a0", "house_cost": 100, "size": 3},
    "orange": {"name": "Turuncu", "hex": "#f39c12", "house_cost": 100, "size": 3},
    "red": {"name": "Kırmızı", "hex": "#e74c3c", "house_cost": 150, "size": 3},
    "yellow": {"name": "Sarı", "hex": "#f1c40f", "house_cost": 150, "size": 3},
    "green": {"name": "Yeşil", "hex": "#27ae60", "house_cost": 200, "size": 3},
    "darkblue": {"name": "Lacivert", "hex": "#2e5cb8", "house_cost": 200, "size": 2},
}

# Classic 40-Tile Dog-Themed Monopoly Board (Index 0..39 clockwise from Bottom-Right GO)
BOARD_TILES: list[dict[str, Any]] = [
    {"index": 0, "type": "go", "name": "Pati Meydanı", "short": "BAŞLA", "icon": "🐾"},
    {
        "index": 1, "type": "property", "group": "brown", "name": "Sokak Kulübesi", "short": "Kulübe",
        "price": 60, "mortgage": 30, "house_cost": 50, "rents": [2, 10, 30, 90, 160, 250],
    },
    {"index": 2, "type": "chest", "name": "Kemik Sandığı", "short": "Sandık", "icon": "🦴"},
    {
        "index": 3, "type": "property", "group": "brown", "name": "Arka Bahçe Çiti", "short": "Bahçe Çiti",
        "price": 60, "mortgage": 30, "house_cost": 50, "rents": [4, 20, 60, 180, 320, 450],
    },
    {"index": 4, "type": "tax", "name": "Veteriner Vergisi", "short": "Vet. Vergi", "amount": 200, "icon": "🩺"},
    {
        "index": 5, "type": "station", "group": "station", "name": "Kuzey Tasma Hattı", "short": "Kuzey Tasma",
        "price": 200, "mortgage": 100, "icon": "🦮",
    },
    {
        "index": 6, "type": "property", "group": "lightblue", "name": "Pug Sokağı", "short": "Pug Sk.",
        "price": 100, "mortgage": 50, "house_cost": 50, "rents": [6, 30, 90, 270, 400, 550],
    },
    {"index": 7, "type": "chance", "name": "Hav Şans", "short": "Hav Şans", "icon": "❓"},
    {
        "index": 8, "type": "property", "group": "lightblue", "name": "Beagle Parkı", "short": "Beagle Prk.",
        "price": 100, "mortgage": 50, "house_cost": 50, "rents": [6, 30, 90, 270, 400, 550],
    },
    {
        "index": 9, "type": "property", "group": "lightblue", "name": "Corgi Bulvarı", "short": "Corgi Blv.",
        "price": 120, "mortgage": 60, "house_cost": 50, "rents": [8, 40, 100, 300, 450, 600],
    },
    {"index": 10, "type": "jail", "name": "Barınak / Kodes", "short": "BARINAK", "icon": "🔒"},
    {
        "index": 11, "type": "property", "group": "pink", "name": "Poodle Kuaförü", "short": "Poodle",
        "price": 140, "mortgage": 70, "house_cost": 100, "rents": [10, 50, 150, 450, 625, 750],
    },
    {
        "index": 12, "type": "utility", "group": "utility", "name": "Kuru Mama Fabrikası", "short": "Mama Fab.",
        "price": 150, "mortgage": 75, "icon": "🥫",
    },
    {
        "index": 13, "type": "property", "group": "pink", "name": "Dalmaçyalı Caddesi", "short": "Dalmaçyalı",
        "price": 140, "mortgage": 70, "house_cost": 100, "rents": [10, 50, 150, 450, 625, 750],
    },
    {
        "index": 14, "type": "property", "group": "pink", "name": "Husky Tepesi", "short": "Husky Tps.",
        "price": 160, "mortgage": 80, "house_cost": 100, "rents": [12, 60, 180, 500, 700, 900],
    },
    {
        "index": 15, "type": "station", "group": "station", "name": "Doğu Tasma Hattı", "short": "Doğu Tasma",
        "price": 200, "mortgage": 100, "icon": "🦮",
    },
    {
        "index": 16, "type": "property", "group": "orange", "name": "Golden Sahili", "short": "Golden Shl.",
        "price": 180, "mortgage": 90, "house_cost": 100, "rents": [14, 70, 200, 550, 750, 950],
    },
    {"index": 17, "type": "chest", "name": "Kemik Sandığı", "short": "Sandık", "icon": "🦴"},
    {
        "index": 18, "type": "property", "group": "orange", "name": "Labrador Bahçesi", "short": "Labrador",
        "price": 180, "mortgage": 90, "house_cost": 100, "rents": [14, 70, 200, 550, 750, 950],
    },
    {
        "index": 19, "type": "property", "group": "orange", "name": "Terrier Meydanı", "short": "Terrier",
        "price": 200, "mortgage": 100, "house_cost": 100, "rents": [16, 80, 220, 600, 800, 1000],
    },
    {"index": 20, "type": "free_parking", "name": "Serbest Köpek Parkı", "short": "SERBEST PARK", "icon": "🌳"},
    {
        "index": 21, "type": "property", "group": "red", "name": "Shiba Inu Sokağı", "short": "Shiba Sk.",
        "price": 220, "mortgage": 110, "house_cost": 150, "rents": [18, 90, 250, 700, 875, 1050],
    },
    {"index": 22, "type": "chance", "name": "Hav Şans", "short": "Hav Şans", "icon": "❓"},
    {
        "index": 23, "type": "property", "group": "red", "name": "Akita Bulvarı", "short": "Akita Blv.",
        "price": 220, "mortgage": 110, "house_cost": 150, "rents": [18, 90, 250, 700, 875, 1050],
    },
    {
        "index": 24, "type": "property", "group": "red", "name": "Samoyed Terası", "short": "Samoyed",
        "price": 240, "mortgage": 120, "house_cost": 150, "rents": [20, 100, 300, 750, 925, 1100],
    },
    {
        "index": 25, "type": "station", "group": "station", "name": "Güney Tasma Hattı", "short": "Güney Tasma",
        "price": 200, "mortgage": 100, "icon": "🦮",
    },
    {
        "index": 26, "type": "property", "group": "yellow", "name": "Bulldog Kulübü", "short": "Bulldog",
        "price": 260, "mortgage": 130, "house_cost": 150, "rents": [22, 110, 330, 800, 975, 1150],
    },
    {
        "index": 27, "type": "property", "group": "yellow", "name": "Boxer Arenası", "short": "Boxer",
        "price": 260, "mortgage": 130, "house_cost": 150, "rents": [22, 110, 330, 800, 975, 1150],
    },
    {
        "index": 28, "type": "utility", "group": "utility", "name": "Su Çeşmesi İdaresi", "short": "Su Çeşmesi",
        "price": 150, "mortgage": 75, "icon": "💧",
    },
    {
        "index": 29, "type": "property", "group": "yellow", "name": "Rottweiler Kalesi", "short": "Rottweiler",
        "price": 280, "mortgage": 140, "house_cost": 150, "rents": [24, 120, 360, 850, 1025, 1200],
    },
    {"index": 30, "type": "go_to_jail", "name": "Barınağa Git!", "short": "BARINAĞA GİT", "icon": "🚨"},
    {
        "index": 31, "type": "property", "group": "green", "name": "Alman Kurdu Vadisi", "short": "Alman Kurdu",
        "price": 300, "mortgage": 150, "house_cost": 200, "rents": [26, 130, 390, 900, 1100, 1275],
    },
    {
        "index": 32, "type": "property", "group": "green", "name": "Doberman Köşkü", "short": "Doberman",
        "price": 300, "mortgage": 150, "house_cost": 200, "rents": [26, 130, 390, 900, 1100, 1275],
    },
    {"index": 33, "type": "chest", "name": "Kemik Sandığı", "short": "Sandık", "icon": "🦴"},
    {
        "index": 34, "type": "property", "group": "green", "name": "Kangal Yaylası", "short": "Kangal",
        "price": 320, "mortgage": 160, "house_cost": 200, "rents": [28, 150, 450, 1000, 1200, 1400],
    },
    {
        "index": 35, "type": "station", "group": "station", "name": "Batı Tasma Hattı", "short": "Batı Tasma",
        "price": 200, "mortgage": 100, "icon": "🦮",
    },
    {"index": 36, "type": "chance", "name": "Hav Şans", "short": "Hav Şans", "icon": "❓"},
    {
        "index": 37, "type": "property", "group": "darkblue", "name": "Kraliyet Köpek Sarayı", "short": "Köpek Sarayı",
        "price": 350, "mortgage": 175, "house_cost": 200, "rents": [35, 175, 500, 1100, 1300, 1500],
    },
    {"index": 38, "type": "tax", "name": "Lüks Mama Vergisi", "short": "Lüks Mama", "amount": 100, "icon": "🥩"},
    {
        "index": 39, "type": "property", "group": "darkblue", "name": "Altın Kemik Malikanesi", "short": "Altın Kemik",
        "price": 400, "mortgage": 200, "house_cost": 200, "rents": [50, 200, 600, 1400, 1700, 2000],
    },
]

# 16 Hav Şans Cards
CHANCE_CARDS: list[dict[str, Any]] = [
    {"id": "ch_go", "text": "Pati Meydanı'na (Başlangıç) koş! +200 🦴 ödül al.", "action": "move_to", "target": 0, "collect_go": True},
    {"id": "ch_samoyed", "text": "Samoyed Terası'na ilerle. Başlangıçtan geçersen +200 🦴 al.", "action": "move_to", "target": 24, "collect_go": True},
    {"id": "ch_poodle", "text": "Poodle Kuaförü'nde tüy kestirme vakti! Başlangıçtan geçersen +200 🦴 al.", "action": "move_to", "target": 11, "collect_go": True},
    {"id": "ch_altin", "text": "Altın Kemik Malikanesi'ne VIP davet! Doğrudan oraya git.", "action": "move_to", "target": 39, "collect_go": True},
    {"id": "ch_station1", "text": "En yakın Tasma Hattı'na koş! Sahibi varsa 2× kira öde.", "action": "nearest_station", "double_rent": True},
    {"id": "ch_station2", "text": "Park yürüyüşü! En yakın Tasma Hattı'na ilerle (sahibi varsa 2× kira).", "action": "nearest_station", "double_rent": True},
    {"id": "ch_util", "text": "En yakın Altyapı'ya (Mama Fabrikası / Su Çeşmesi) git. Sahibi varsa zar×10 öde!", "action": "nearest_utility"},
    {"id": "ch_kuzey", "text": "Kuzey Tasma Hattı'na git. Başlangıçtan geçersen +200 🦴 al.", "action": "move_to", "target": 5, "collect_go": True},
    {"id": "ch_back3", "text": "Sincap peşine düştün! 3 kare geri git.", "action": "move_rel", "delta": -3},
    {"id": "ch_jail", "text": "Komşunun terliğini kemirdin! Doğrudan Barınağa (Kodes) git.", "action": "go_to_jail"},
    {"id": "ch_free_jail", "text": "🎟️ Özgür Pati Belgesi! Barınaktan ücretsiz çıkabilir veya takas edebilirsin.", "action": "jail_card"},
    {"id": "ch_bonus50", "text": "Kemik Bankası sana temettü ödedi: +50 🦴 kazandın!", "action": "gain", "amount": 50},
    {"id": "ch_bonus150", "text": "Köpek Güzellik Yarışması sponsorluk primi: +150 🦴 kazandın!", "action": "gain", "amount": 150},
    {"id": "ch_fine15", "text": "Parkta tasmasız hızlı koştun! 15 🦴 ceza öde.", "action": "pay", "amount": 15},
    {"id": "ch_repairs", "text": "Kulübe bakımı! Her kulübe için 25 🦴, her villa için 100 🦴 öde.", "action": "repairs", "house": 25, "hotel": 100},
    {"id": "ch_chairman", "text": "Sürü Lideri seçildin! Diğer her oyuncuya 50 🦴 ikram et.", "action": "pay_each", "amount": 50},
]

# 16 Kemik Sandığı Cards
CHEST_CARDS: list[dict[str, Any]] = [
    {"id": "cc_go", "text": "Pati Meydanı'na (Başlangıç) dön ve +200 🦴 kap!", "action": "move_to", "target": 0, "collect_go": True},
    {"id": "cc_bank200", "text": "Kemik Bankası lehine hata yaptı: +200 🦴 kazandın!", "action": "gain", "amount": 200},
    {"id": "cc_vet50", "text": "Yıllık aşı ve tüy bakımı: 50 🦴 öde.", "action": "pay", "amount": 50},
    {"id": "cc_stock50", "text": "Ödül bisküvisi hisselerinden +50 🦴 temettü aldın!", "action": "gain", "amount": 50},
    {"id": "cc_free_jail", "text": "🎟️ Özgür Pati Belgesi! Barınaktan ücretsiz çıkış kartı kazandın.", "action": "jail_card"},
    {"id": "cc_jail", "text": "Postacıyı kovaladın! Doğrudan Barınağa (Kodes) git.", "action": "go_to_jail"},
    {"id": "cc_bday", "text": "Doğum günün kutlu olsun! Diğer her köpekten +10 🦴 hediye al.", "action": "collect_each", "amount": 10},
    {"id": "cc_refund20", "text": "Mama vergisi iadesi: +20 🦴 kazandın!", "action": "gain", "amount": 20},
    {"id": "cc_ins100", "text": "Pati sigortan doldu: +100 🦴 tahsil et!", "action": "gain", "amount": 100},
    {"id": "cc_hosp100", "text": "Acil veteriner kontrolü: 100 🦴 öde.", "action": "pay", "amount": 100},
    {"id": "cc_school50", "text": "Köpek eğitim akademisi harcı: 50 🦴 öde.", "action": "pay", "amount": 50},
    {"id": "cc_consult25", "text": "Koku dedektifliği danışmanlık ücreti: +25 🦴 al!", "action": "gain", "amount": 25},
    {"id": "cc_repairs", "text": "Park düzenleme vergisi! Her kulübe için 40 🦴, her villa için 115 🦴 öde.", "action": "repairs", "house": 40, "hotel": 115},
    {"id": "cc_beauty10", "text": "En Parlak Tüy yarışmasında 2. oldun: +10 🦴 ödül!", "action": "gain", "amount": 10},
    {"id": "cc_inherit100", "text": "Bahçede gömülü eski kemik hazinesi buldun: +100 🦴!", "action": "gain", "amount": 100},
    {"id": "cc_fund100", "text": "Tatil maması fonu vadesi doldu: +100 🦴 kazandın!", "action": "gain", "amount": 100},
]


def get_group_tile_indices(group: str) -> list[int]:
    return [t["index"] for t in BOARD_TILES if t.get("group") == group]
