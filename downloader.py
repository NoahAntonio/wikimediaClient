import os
import requests
from pathlib import Path

def download_image(url, save_path, user_agent):
    """
    Download a single image from a URL to a specified path.

    Args:
        url (str): The URL of the image.
        save_path (str): The full path where the image will be saved.
        user_agent (str): User agent string for the request.

    Returns:
        bool: True if successful, False otherwise.
    """
    headers = {"User-Agent": user_agent}
    try:
        response = requests.get(url, stream=True, headers=headers)
        response.raise_for_status()
        
        with open(save_path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        return True
    except requests.exceptions.RequestException as e:
        print(f"Failed to download {url}: {e}")
        return False

def download_batch(images, output_dir, user_agent):
    """
    Download a batch of images.

    Args:
        images (list): List of image dictionaries (must contain 'url' and 'title').
        output_dir (str): Directory to save images.
        user_agent (str): User agent string for the request.
    """
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    
    print(f"Downloading {len(images)} images to {output_dir}...")
    
    success_count = 0
    for img in images:
        url = img.get("url")
        title = img.get("title", "untitled")
        
        if not url:
            print(f"Skipping {title}: No URL found.")
            continue
            
        # Sanitize filename
        filename = "".join(x for x in title if x.isalnum() or x in "._- ").strip()
        if not filename:
            filename = f"image_{success_count}"
        
        # Ensure extension
        if not os.path.splitext(filename)[1]:
             # Try to guess extension from URL or default to .jpg
             ext = os.path.splitext(url)[1]
             if not ext:
                 ext = ".jpg"
             filename += ext

        save_path = output_path / filename
        
        print(f"Downloading {title}...")
        if download_image(url, save_path, user_agent):
            success_count += 1
            
    print(f"Download complete. Successfully downloaded {success_count}/{len(images)} images.")
