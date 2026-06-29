"""
Extract itineraries from .docx files and insert them as tour packages into Supabase.
"""
import os, re, json, sys
from pathlib import Path

try:
    from docx import Document
except ImportError:
    print("Installing python-docx...")
    os.system(f"{sys.executable} -m pip install python-docx")
    from docx import Document

try:
    from supabase import create_client
except ImportError:
    print("Installing supabase...")
    os.system(f"{sys.executable} -m pip install supabase")
    from supabase import create_client

SUPABASE_URL = "https://vdkxqvpwtclkgzpnmigb.supabase.co"
SUPABASE_KEY = ""

ITINERARY_DIR = Path(__file__).parent.parent.parent / "itinerary"

def slugify(text):
    return re.sub(r'(^-|-$)', '', re.sub(r'[^a-z0-9]+', '-', text.lower().strip()))

def extract_text(docx_path):
    doc = Document(docx_path)
    return '\n'.join(p.text for p in doc.paragraphs)

def detect_destination(text):
    lower = text.lower()
    if any(w in lower for w in ['ladakh', 'leh', 'pangong', 'nubra', 'zanskar', 'hanle', 'changthang', 'markha', 'stok']):
        return 'ladakh'
    if any(w in lower for w in ['spiti', 'kinnaur', 'dharamshala', 'dalhousie', 'chamba', 'himachal', 'indrahar']):
        return 'himachal'
    if any(w in lower for w in ['kashmir']):
        return 'ladakh'
    return 'himachal'

def detect_category(text):
    lower = text.lower()
    if any(w in lower for w in ['trek', 'trekking', 'trail']):
        return 'trek'
    if any(w in lower for w in ['spiritual', 'monastery', 'festival', 'pilgrimage']):
        return 'spiritual'
    return 'tour'

def detect_difficulty(text):
    lower = text.lower()
    if any(w in lower for w in ['challenging', 'strenuous', 'difficult', 'demanding']):
        return 'Challenging'
    if any(w in lower for w in ['moderate', 'medium']):
        return 'Moderate'
    return 'Easy'

def extract_duration(text):
    m = re.search(r'(\d+)\s*(?:nights?|days?)', text, re.I)
    if m:
        return int(m.group(1))
    days = re.findall(r'day\s*\d+', text, re.I)
    return len(days) if days else 7

def extract_itinerary(text):
    days = []
    pattern = re.compile(r'Day\s*(\d+)\s*[|:–—\-]\s*(.+?)(?:\n|$)', re.I)
    matches = list(pattern.finditer(text))
    
    for i, match in enumerate(matches):
        day_num = int(match.group(1))
        title = match.group(2).strip()
        
        start = match.end()
        end = matches[i+1].start() if i+1 < len(matches) else min(start + 600, len(text))
        desc = text[start:end].strip()
        desc = re.sub(r'\n+', ' ', desc)[:500]
        
        days.append({"day": day_num, "title": title, "description": desc})
    
    return days

def extract_section(text, header_pattern, end_pattern=None):
    m = re.search(header_pattern, text, re.I)
    if not m:
        return []
    start = m.end()
    if end_pattern:
        end_m = re.search(end_pattern, text[start:], re.I)
        end = start + end_m.start() if end_m else start + 2000
    else:
        end = start + 2000
    
    section = text[start:end]
    lines = [l.strip().lstrip('-•* ').strip() for l in section.split('\n')]
    return [l for l in lines if 5 < len(l) < 200][:10]

def extract_highlights(text):
    return extract_section(text, r'(?:trip\s*)?highlights?\s*\n', r'\n(?:detailed|itinerary|day\s*1)')

def extract_inclusions(text):
    items = extract_section(text, r'inclusions?\s*\n', r'exclusions?')
    return items if items else ['Accommodation', 'Meals as per itinerary', 'All transfers by private vehicle']

def extract_exclusions(text):
    items = extract_section(text, r'exclusions?\s*\n')
    return items if items else ['Airfare', 'Personal expenses', 'Travel insurance']

def extract_description(text, name):
    lines = [l.strip() for l in text.split('\n') if len(l.strip()) > 60]
    desc = ' '.join(lines[:3])[:600]
    return desc if desc else f"Experience the magic of {name} with EcoExplores — your trusted partner for extraordinary Himalayan adventures."

def extract_best_season(text):
    m = re.search(r'(?:validity|best\s*(?:time|season))[:\s]*(.+?)(?:\n|$)', text, re.I)
    if m:
        return m.group(1).strip()[:50]
    return 'April to October'

def main():
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
    
    files = sorted([f for f in ITINERARY_DIR.iterdir() if f.suffix == '.docx' and 'Monastery Festivals' not in f.name])
    print(f"Processing {len(files)} itinerary files...\n")
    
    for f in files:
        try:
            text = extract_text(f)
            name = f.stem.strip()
            # Remove trailing year
            name = re.sub(r'\s*\d{4}\s*$', '', name).strip()
            
            itinerary = extract_itinerary(text)
            highlights = extract_highlights(text)
            
            pkg = {
                "name": name,
                "slug": slugify(name),
                "destination": detect_destination(text),
                "category": detect_category(text),
                "duration_days": extract_duration(text),
                "price_from": 25000,
                "price_per": "person",
                "tagline": highlights[0] if highlights else f"A curated {name} experience with EcoExplores",
                "description": extract_description(text, name),
                "itinerary_json": itinerary,
                "inclusions": extract_inclusions(text),
                "exclusions": extract_exclusions(text),
                "highlights": highlights[:5] if highlights else ["Expert local guides", "Curated route"],
                "difficulty": detect_difficulty(text),
                "best_season": extract_best_season(text),
                "group_size_min": 2,
                "group_size_max": 12,
                "is_active": True,
                "is_featured": False,
                "is_seasonal_promo": False,
                "sort_order": files.index(f) + 1,
            }
            
            # Upsert by slug
            result = supabase.table("tour_packages").upsert(pkg, on_conflict="slug").execute()
            
            if result.data:
                print(f"  ✓ {name} ({pkg['destination']}, {pkg['category']}, {pkg['duration_days']}d, {len(itinerary)} days)")
            else:
                print(f"  ✗ {name}: No data returned")
                
        except Exception as e:
            print(f"  ✗ {f.name}: {e}")
    
    # Count total packages
    count = supabase.table("tour_packages").select("id", count="exact").execute()
    print(f"\nDone! Total packages in database: {count.count}")

if __name__ == "__main__":
    main()
