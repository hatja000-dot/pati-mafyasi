"""
Exact Ca$h 'n Guns (Second Edition) constants, 64-card loot deck,
16 special powers, painting scoring table, and Pati Mafyası cat avatars.
"""

MAX_ROUNDS = 8
MIN_PLAYERS = 4
MAX_PLAYERS = 8
DEFAULT_MAX_WOUNDS = 3
UNBREAKABLE_MAX_WOUNDS = 5
DIAMOND_MAJORITY_BONUS = 60_000

# Exact 2nd Edition Painting Set Payout Table (count -> total value)
PAINTING_VALUES = {
    0: 0,
    1: 4_000,
    2: 12_000,
    3: 30_000,
    4: 60_000,
    5: 100_000,
    6: 150_000,
    7: 200_000,
    8: 300_000,
    9: 400_000,
    10: 500_000,
    11: 500_000,  # Edge case: 10 paintings + Collector power
}

PAINTING_TITLES = [
    "Miyav Lisa",
    "İnci Küpeli Kedi",
    "Çığlık Atan Tekir",
    "Yıldızlı Çatı",
    "Son Somon Yemeği",
    "Venüs'ün Patisi",
    "Gece Bekçisi Siyam",
    "Belleğin Kedi Otu",
    "Büyük Dalga & Kuru Mama",
    "Kraliyet Fötrü",
]

# 8 Bespoke Mafia Cat Avatars
CAT_AVATARS = [
    {
        "id": "don_tekir",
        "name": "Don Tekir",
        "title": "Fötr Şapkalı Baron",
        "color": "#e67e22",
        "accent": "#f39c12",
    },
    {
        "id": "madam_siyam",
        "name": "Madam Siyam",
        "title": "İnci Kolyeli Kraliçe",
        "color": "#9b59b6",
        "accent": "#c39bd3",
    },
    {
        "id": "kara_pence",
        "name": "Kara Pençe",
        "title": "Güneş Gözlüklü Tetikçi",
        "color": "#34495e",
        "accent": "#5dade2",
    },
    {
        "id": "pamuk_pasa",
        "name": "Pamuk Paşa",
        "title": "Papyonlu İran Lordu",
        "color": "#ecf0f1",
        "accent": "#e74c3c",
    },
    {
        "id": "biyikli_sarman",
        "name": "Bıyıklı Sarman",
        "title": "Bıyıklı Kasa Hırsızı",
        "color": "#d4ac0d",
        "accent": "#f9e79f",
    },
    {
        "id": "duman_reis",
        "name": "Duman Reis",
        "title": "Kedi Otlu Stratejist",
        "color": "#7f8c8d",
        "accent": "#1abc9c",
    },
    {
        "id": "cizgili_boncuk",
        "name": "Çizgili Boncuk",
        "title": "Kırmızı Fularlı Bela",
        "color": "#c0392b",
        "accent": "#f5b041",
    },
    {
        "id": "gece_golgesi",
        "name": "Gece Gölgesi",
        "title": "Monoküllü Hayalet",
        "color": "#2c3e50",
        "accent": "#af7ac5",
    },
]

# All 16 Official Ca$h 'n Guns 2nd Edition Special Powers (Pati Güçleri)
SPECIAL_POWERS = {
    "collector": {
        "id": "collector",
        "name": "Koleksiyoncu",
        "en_name": "The Collector",
        "badge": "🎨",
        "description": "Oyun sonunda bu güç fazladan +1 Tablo sayılır ve tablo setine eklenir.",
    },
    "cunning": {
        "id": "cunning",
        "name": "Kurnaz",
        "en_name": "The Cunning",
        "badge": "🦊",
        "description": "Nişan alma bittikten sonra (Çaylak'tan sonra) oynadığın mermi kartını elindeki başka bir kartla değiştirebilirsin.",
    },
    "cute": {
        "id": "cute",
        "name": "Tatlı Pati",
        "en_name": "The Cute",
        "badge": "🐾",
        "description": "Ganimet paylaşımında ayaktaysan, paylaşım başlamadan masada varsa bir $5.000 banknotu bedavadan kaparsın.",
    },
    "dictator": {
        "id": "dictator",
        "name": "Diktatör",
        "en_name": "The Dictator",
        "badge": "👑",
        "description": "Paylaşımda ayaktaysan turda 1 kez, sırası gelen bir oyuncunun belirli bir ganimet türünü seçmesini yasaklayabilirsin.",
    },
    "doctor": {
        "id": "doctor",
        "name": "Veteriner",
        "en_name": "The Doctor",
        "badge": "🩺",
        "description": "Eğildiğinde veya vurulup yere yattığında (elenmediysen) anında 1 yaranı iyileştirirsin.",
    },
    "good_friend": {
        "id": "good_friend",
        "name": "İyi Dost",
        "en_name": "The Good Friend",
        "badge": "🤝",
        "description": "Başka bir oyuncu Şarjör kullanarak atılanlardan BANG! aldığında, sen de atılanlardan 1 BANG! kartını eline geri alırsın.",
    },
    "greedy": {
        "id": "greedy",
        "name": "Açgözlü",
        "en_name": "The Greedy",
        "badge": "💰",
        "description": "Ganimet paylaşımındaki ilk sırasında tek seferde 2 ganimet kartı alabilirsin; ama o turun kalanında başka pay alamazsın.",
    },
    "hustler": {
        "id": "hustler",
        "name": "Üçkağıtçı",
        "en_name": "The Hustler",
        "badge": "🃏",
        "description": "Her turun başında bir rakibinin elinden rastgele 1 mermi kartı çeker, kendi elinden 1 kartı ona verirsin.",
    },
    "junk_dealer": {
        "id": "junk_dealer",
        "name": "Hurdacı",
        "en_name": "The Junk Dealer",
        "badge": "📦",
        "description": "Paylaşımda turda 1 kez, aldığın ganimet kartını gelecek turların kapalı destelerinden rastgele bir kartla değiştirebilirsin.",
    },
    "kid": {
        "id": "kid",
        "name": "Çaylak",
        "en_name": "The Kid",
        "badge": "⚡",
        "description": "Nişan alma aşamasında diğer tüm oyuncular hedefini kilitledikten SONRA kime nişan alacağını seçersin.",
    },
    "lucky_man": {
        "id": "lucky_man",
        "name": "Şanslı Pati",
        "en_name": "The Lucky Man",
        "badge": "🍀",
        "description": "Aynı turda 2 veya daha fazla BANG! ile vurulursan HİÇ yara almazsın ve ganimet paylaşımında ayakta kalırsın!",
    },
    "professional": {
        "id": "professional",
        "name": "Profesyonel",
        "en_name": "The Professional",
        "badge": "🕶️",
        "description": "Ayaktaysan ve BANG! oynayıp nişan aldığın hedef eğilirse, BANG! kartını açıp hedefin kasasından rastgele 1 ganimet çalarsın.",
    },
    "smart": {
        "id": "smart",
        "name": "Zeki",
        "en_name": "The Smart",
        "badge": "🧠",
        "description": "Nişan aldığın oyuncu eğilirse, oynadığın mermi kartını eline geri alıp yerine elinden başka bir kart atabilirsin.",
    },
    "stealthy": {
        "id": "stealthy",
        "name": "Sinsi",
        "en_name": "The Stealthy",
        "badge": "🥷",
        "description": "Cesaret testinde eğildiğinde, masada varsa anında bir $10.000 banknotu gizlice cebe indirirsin.",
    },
    "unbreakable": {
        "id": "unbreakable",
        "name": "Yıkılmaz Tekir",
        "en_name": "The Unbreakable",
        "badge": "🛡️",
        "description": "Standart 3 yara yerine ancak 5. yarayı aldığında oyun dışı kalırsın.",
    },
    "vulture": {
        "id": "vulture",
        "name": "Akbaba",
        "en_name": "The Vulture",
        "badge": "🦅",
        "description": "Başka bir oyuncu elendiğinde onun topladığı ganimetlerden rastgele 2 kartı kendi kasana alırsın.",
    },
}

LOOT_CATEGORIES = {
    "bill": "Banknot",
    "diamond": "Elmas",
    "painting": "Tablo",
    "medkit": "İlk Yardım",
    "clip": "Şarjör",
    "godfather": "Başkedi Mührü",
}


def build_loot_deck() -> list[dict]:
    """
    Create the exact 64-card Ca$h 'n Guns 2nd Edition Loot Deck:
    - 40 Banknotes: 15x $5k, 15x $10k, 10x $20k
    - 9 Diamonds: 5x $1k, 3x $5k, 1x $10k
    - 10 Paintings
    - 2 First Aid Kits (Medkits)
    - 3 Clips (Magazines)
    Total = 64 cards.
    """
    deck: list[dict] = []
    cid = 1

    # 40 Bills
    for value, count in [(5_000, 15), (10_000, 15), (20_000, 10)]:
        for _ in range(count):
            deck.append({
                "id": f"loot_{cid}",
                "type": "bill",
                "value": value,
                "label": f"${value:,}".replace(",", "."),
            })
            cid += 1

    # 9 Diamonds
    for value, count in [(1_000, 5), (5_000, 3), (10_000, 1)]:
        for _ in range(count):
            deck.append({
                "id": f"loot_{cid}",
                "type": "diamond",
                "value": value,
                "label": f"Elmas ${value:,}".replace(",", "."),
            })
            cid += 1

    # 10 Paintings
    for title in PAINTING_TITLES:
        deck.append({
            "id": f"loot_{cid}",
            "type": "painting",
            "value": 0,
            "title": title,
            "label": title,
        })
        cid += 1

    # 2 Medkits
    for _ in range(2):
        deck.append({
            "id": f"loot_{cid}",
            "type": "medkit",
            "value": 0,
            "label": "İlk Yardım",
        })
        cid += 1

    # 3 Clips
    for _ in range(3):
        deck.append({
            "id": f"loot_{cid}",
            "type": "clip",
            "value": 0,
            "label": "Şarjör",
        })
        cid += 1

    assert len(deck) == 64, f"Expected 64 loot cards, got {len(deck)}"
    return deck


def calculate_painting_score(count: int) -> int:
    return PAINTING_VALUES.get(min(count, 11), 500_000)
