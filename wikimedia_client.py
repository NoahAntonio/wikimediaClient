import requests
import urllib.parse

class WikimediaClient:
    BASE_URL = "https://commons.wikimedia.org/w/api.php"

    def __init__(self, user_agent):
        self.user_agent = user_agent

    def search_images(self, query, limit=10):
        """
        Search for images on Wikimedia Commons.

        Args:
            query (str): The search keyword.
            limit (int): The maximum number of results to return.

        Returns:
            list: A list of dictionaries containing image details.
        """
        params = {
            "action": "query",
            "generator": "search",
            "gsrsearch": query,
            "gsrnamespace": 6,  # File namespace
            "gsrlimit": limit,
            "prop": "imageinfo",
            "iiprop": "url|size|dimensions|mime|extmetadata|user",
            "format": "json"
        }
        
        headers = {
            "User-Agent": self.user_agent
        }

        try:
            response = requests.get(self.BASE_URL, params=params, headers=headers)
            response.raise_for_status()
            data = response.json()
            
            images = []
            pages = data.get("query", {}).get("pages", {})
            
            for page_id, page_data in pages.items():
                if "imageinfo" in page_data:
                    image_info = page_data["imageinfo"][0]
                    images.append({
                        "pageid": page_id,
                        "title": page_data.get("title"),
                        "url": image_info.get("url"),
                        "descriptionurl": image_info.get("descriptionurl"),
                        "size": image_info.get("size"),
                        "width": image_info.get("width"),
                        "height": image_info.get("height"),
                        "user": image_info.get("user"),
                        "extmetadata": image_info.get("extmetadata", {})
                    })
            
            return images

        except requests.exceptions.RequestException as e:
            print(f"Error fetching data from Wikimedia API: {e}")
            return []
