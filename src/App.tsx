import { useState, useEffect } from 'react'
import { getPopularMovies, searchMovies } from './tmdb'
import './App.css'
import { supabase } from './supabase'
import type { User } from '@supabase/supabase-js'
interface Movie {
    id: number;
    title: string;
    poster_path: string | null;
    overview: string;
    vote_average: number;
    release_date: string;
}
function App() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [heading, setHeading] = useState("Popular Movies");
  const [user, setUser] = useState<User | null>(null);
  const [favorites, setFavorites] = useState<Movie[]>([]);
useEffect(() => {
    getPopularMovies()
        .then(setMovies)
        .catch(console.error);
}, []);
useEffect(() => {
    const { data: { subscription } } =
        supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

    return () => {
        subscription.unsubscribe();
    };
}, []);
async function handleLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
            redirectTo: window.location.origin + import.meta.env.BASE_URL
        }
    });

    if (error) {
        console.error(error);
    }
}

async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error(error);
        return;
    }

    setFavorites([]);
    setMovies([]);
    setSearchQuery("");
    setHeading("Popular Movies");
    await handlePopularMovies();
}
async function handleAddFavorite(movie: Movie) {
    if (!user) {
        return;
    }

    const { error } = await supabase
        .from("favorites")
        .insert({
            user_id: user.id,
            movie_id: movie.id,
            title: movie.title,
            poster_path: movie.poster_path,
            vote_average: movie.vote_average,
            release_date: movie.release_date
        });

if (error) {
    console.error(error);

    if (error.code === "23505") {
        alert("This movie is already in your favorites!");
    } else {
        alert("Could not add movie to favorites.");
    }
} else {
    alert("Movie added to favorites!");
}
}
async function handleShowFavorites() {
    if (!user) {
        return;
    }

    const { data, error } = await supabase
        .from("favorites")
        .select("*")
        .eq("user_id", user.id);

    if (error) {
        console.error(error);
        return;
    }

    const savedMovies: Movie[] = data.map((favorite) => ({
        id: favorite.movie_id,
        title: favorite.title,
        poster_path: favorite.poster_path,
        overview: "",
        vote_average: favorite.vote_average,
        release_date: favorite.release_date
    }));

    setFavorites(savedMovies);
    setMovies(savedMovies);
    setHeading("My Favorites");
}
async function handleRemoveFavorite(movie: Movie) {
    if (!user) {
        return;
    }

    const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", user.id)
        .eq("movie_id", movie.id);

    if (error) {
        console.error(error);
        alert("Could not remove movie.");
    } else {
        alert("Movie removed from favorites!");
        await handleShowFavorites();
    }
}

async function handleSearch() {
    if (!searchQuery.trim()) {
        return;
    }

    try {
        const results = await searchMovies(searchQuery);
        setMovies(results);
        setHeading(`Search Results for "${searchQuery}"`);
    } catch (error) {
        console.error(error);
    }
}
async function handlePopularMovies() {
    try {
        const results = await getPopularMovies();
        setMovies(results);
        setHeading("Popular Movies");
        setSearchQuery("");
    } catch (error) {
        console.error(error);
    }
}

  return (
    <div>
      <h1>Movie Explorer</h1>
      <p>Discover movies and save your favorites!</p>
{user ? (
    <div>
        <p>Welcome, {user.user_metadata.user_name || user.email}!</p>
        <button onClick={handleLogout}>Logout</button>
    </div>
) : (
    <button onClick={handleLogin}>Login with GitHub</button>
)}

     <input
    type="text"
    placeholder="Search for a movie..."
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
/>

      <button onClick={handleSearch}>Search</button>
      <button onClick={handlePopularMovies}>
    Popular Movies
</button>
{user && (
    <button onClick={handleShowFavorites}>
        My Favorites
    </button>
)}

      <h2>
    {heading === "My Favorites"
        ? `My Favorites (${favorites.length})`
        : heading}
</h2>

      <div className="movie-grid">
    {movies.map((movie) => (
        <div className="movie-card" key={movie.id}>
            {movie.poster_path && (
                <img
                    src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                    alt={movie.title}
                    width="200"
                />
            )}
            <h3>{movie.title}</h3>
            <p>Rating: {movie.vote_average.toFixed(1)}/10</p>
            <p>Release Date: {movie.release_date}</p>
          {user && (
    heading === "My Favorites" ? (
        <button onClick={() => handleRemoveFavorite(movie)}>
            Remove from Favorites
        </button>
    ) : (
        <button onClick={() => handleAddFavorite(movie)}>
            Add to Favorites
        </button>
    )
)}

        </div>
    ))}
</div>
    </div>
  )
}

export default App