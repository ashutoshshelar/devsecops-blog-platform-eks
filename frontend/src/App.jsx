import { useEffect, useState } from "react";

export default function App() {
  const [posts, setPosts] = useState([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/posts");
      if (!res.ok) throw new Error("could not load posts");
      setPosts(await res.json());
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(event) {
    event.preventDefault();
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "could not create post");
      }
      setTitle("");
      setBody("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main>
      <h1>DevSecOps Blog</h1>
      <form onSubmit={submit}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          maxLength={200}
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write something..."
          rows={4}
        />
        <button type="submit">Publish</button>
      </form>
      {error && <p className="error">{error}</p>}
      {posts.map((post) => (
        <article key={post.id}>
          <h2>{post.title}</h2>
          <small>{new Date(post.created_at).toLocaleString()}</small>
          <p>{post.body}</p>
        </article>
      ))}
    </main>
  );
}
