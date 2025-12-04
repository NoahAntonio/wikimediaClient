import os
import argparse
from dotenv import load_dotenv
from wikimedia_client import WikimediaClient
from downloader import download_batch

load_dotenv()

def main():
    parser = argparse.ArgumentParser(description="Wikimedia Image Downloader")
    parser.add_argument("keywords", nargs="+", help="Keywords to search for")
    parser.add_argument("--limit", type=int, default=10, help="Number of images to download (default: 10)")
    parser.add_argument("--output", default="./images", help="Output directory (default: ./images)")
    
    args = parser.parse_args()
    
    query = " ".join(args.keywords)
    limit = args.limit
    output_dir = args.output
    
    # Get User Agent from env or use default
    user_agent = os.getenv("APP_USER_AGENT", "WikimediaImageDownloader/1.0 (https://github.com/example/project; example@example.com)")
    
    print(f"Searching for '{query}' (limit: {limit})...")
    
    client = WikimediaClient(user_agent)
    images = client.search_images(query, limit)
    
    if not images:
        print("No images found.")
        return

    print(f"Found {len(images)} images.")
    
    download_batch(images, output_dir, user_agent)

if __name__ == "__main__":
    main()
