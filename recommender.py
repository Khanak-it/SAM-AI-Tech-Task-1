import pandas as pd
import ast
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


class MovieRecommender:

    def __init__(self):
        self.movies = None
        self.similarity = None

    # -----------------------------
    # Convert JSON string to list
    # -----------------------------
    def convert(self, obj):
        L = []

        try:
            for i in ast.literal_eval(obj):
                L.append(i["name"])
        except:
            pass

        return L

    # -----------------------------
    # Load Dataset
    # -----------------------------
    def load_data(self):

        movies = pd.read_csv("dataset/tmdb_5000_movies.csv")
        credits = pd.read_csv("dataset/tmdb_5000_credits.csv")

        movies = movies.merge(credits, on="title")

        movies = movies[
            [
                "movie_id",
                "title",
                "overview",
                "genres",
                "keywords",
                "cast",
                "crew"
            ]
        ]

        movies.dropna(inplace=True)

        movies["genres"] = movies["genres"].apply(self.convert)
        movies["keywords"] = movies["keywords"].apply(self.convert)
        movies["cast"] = movies["cast"].apply(self.convert)

        # Director

        def fetch_director(obj):

            L = []

            try:
                for i in ast.literal_eval(obj):

                    if i["job"] == "Director":
                        L.append(i["name"])
                        break

            except:
                pass

            return L

        movies["crew"] = movies["crew"].apply(fetch_director)

        # Convert overview to words

        movies["overview"] = movies["overview"].apply(lambda x: x.split())

        # Remove spaces

        movies["genres"] = movies["genres"].apply(
            lambda x: [i.replace(" ", "") for i in x]
        )

        movies["keywords"] = movies["keywords"].apply(
            lambda x: [i.replace(" ", "") for i in x]
        )

        movies["cast"] = movies["cast"].apply(
            lambda x: [i.replace(" ", "") for i in x]
        )

        movies["crew"] = movies["crew"].apply(
            lambda x: [i.replace(" ", "") for i in x]
        )

        # Create tags

        movies["tags"] = (
            movies["overview"] +
            movies["genres"] +
            movies["keywords"] +
            movies["cast"] +
            movies["crew"]
        )

        new_df = movies[["movie_id", "title", "tags"]]

        new_df["tags"] = new_df["tags"].apply(
            lambda x: " ".join(x).lower()
        )

        self.movies = new_df

    # -----------------------------
    # Train AI
    # -----------------------------
    def train(self):

        tfidf = TfidfVectorizer(
            max_features=5000,
            stop_words="english"
        )

        vectors = tfidf.fit_transform(self.movies["tags"])

        self.similarity = cosine_similarity(vectors)

    # -----------------------------
    # Recommend Movies
    # -----------------------------
    def recommend(self, movie):

        movie = movie.lower()

        if movie not in self.movies["title"].str.lower().values:

            return []

        index = self.movies[
            self.movies["title"].str.lower() == movie
        ].index[0]

        distances = list(enumerate(self.similarity[index]))

        distances = sorted(
            distances,
            reverse=True,
            key=lambda x: x[1]
        )

        recommendations = []

        for i in distances[1:11]:

            recommendations.append({
                "title": self.movies.iloc[i[0]].title,
                "score": round(i[1] * 100, 2)
            })

        return recommendations