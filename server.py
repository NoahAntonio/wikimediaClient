from flask import Flask, request, jsonify, send_from_directory
from wikimedia_client import WikimediaClient
from downloader import download_batch
import os

app = Flask(__name__, static_folder=os.path.abspath('static'))

# Initialize client
USER_AGENT = "WikimediaImageClient/1.0 (contact@example.com)"
client = WikimediaClient(user_agent=USER_AGENT)

@app.route('/')
def index():
    print("Index route hit")
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('static', path)

@app.route('/api/search', methods=['GET'])
def search():
    query = request.args.get('query')
    limit = request.args.get('limit', default=10, type=int)
    
    if not query:
        return jsonify({"error": "Query parameter is required"}), 400
        
    try:
        results = client.search_images(query, limit)
        return jsonify(results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/download', methods=['POST'])
def download():
    data = request.json
    if not data or 'images' not in data:
        return jsonify({"error": "No images provided"}), 400
        
    images = data['images']
    output_dir = os.path.join(os.getcwd(), 'downloads')
    
    try:
        # download_batch prints to stdout, we might want to capture that or just trust it works
        # For now, we just run it.
        download_batch(images, output_dir, USER_AGENT)
        return jsonify({"message": f"Started download of {len(images)} images to {output_dir}", "output_dir": output_dir})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5001)
