from flask import Flask, render_template, request, jsonify
from recommender import MovieRecommender

app = Flask(__name__)

# -----------------------------
# Load AI Model
# -----------------------------
model = MovieRecommender()
model.load_data()
model.train()

print("✅ AI Recommendation Model Loaded Successfully")


# -----------------------------
# Home Page
# -----------------------------
@app.route("/")
def home():
    return render_template("index.html")


# -----------------------------
# Get All Movie Titles
# -----------------------------
@app.route("/movies", methods=["GET"])
def get_movies():

    movies = model.movies["title"].tolist()

    return jsonify(movies)


# -----------------------------
# Recommend Movies
# -----------------------------
@app.route("/recommend", methods=["POST"])
def recommend():

    data = request.get_json()

    movie = data.get("movie")

    recommendations = model.recommend(movie)

    return jsonify(recommendations)


# -----------------------------
# Run Server
# -----------------------------
if __name__ == "__main__":

    app.run(debug=True)