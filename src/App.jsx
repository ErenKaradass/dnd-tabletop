
import { useEffect, useState } from "react";
import "./App.css";
import { supabase } from "./supabase";

function App() {
  const [characters, setCharacters] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  
useEffect(() => {
  async function loadCharacters() {
    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .order("id");

    if (error) {
      setError(error.message);
    } else {
      setCharacters(data);
    }

    setLoading(false);
  }

  loadCharacters();

  const channel = supabase
    .channel("characters-changes")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "characters",
      },
      (payload) => {
        if (payload.eventType === "UPDATE") {
          setCharacters(previous =>
            previous.map(character =>
              character.id === payload.new.id
                ? { ...character, ...payload.new }
                : character
            )
          );
        }

        if (payload.eventType === "INSERT") {
          setCharacters(previous => [
            ...previous,
            payload.new
          ]);
        }

        if (payload.eventType === "DELETE") {
          setCharacters(previous =>
            previous.filter(
              character => character.id !== payload.old.id
            )
          );
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);


  

  
async function handleCellClick(x, y) {
  if (selected === null) return;

  const { error } = await supabase
    .from("characters")
    .update({ x, y })
    .eq("id", selected);

  if (error) {
    console.error("Could not move character:", error);
    alert("Failed to save movement: " + error.message);
    return;
  }

  setCharacters(previous =>
    previous.map(character =>
      character.id === selected
        ? { ...character, x, y }
        : character
    )
  );

  setSelected(null);
}


  if (loading) {
    return <div className="app">Loading characters...</div>;
  }

  if (error) {
    return <div className="app">Database error: {error}</div>;
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="logo">⚔ DUNGEON TABLE</div>
        <div className="campaign">Campaign: The Lost Kingdom</div>
        <div className="status">● SUPABASE CONNECTED</div>
      </header>

      <main className="layout">
        <aside className="sidebar">
          <h2>Party Members</h2>

          {characters.filter(c => !c.enemy).map(character => (
            <div
              key={character.id}
              className={`character-card ${
                selected === character.id ? "active" : ""
              }`}
              onClick={() => setSelected(character.id)}
            >
              <div
                className="avatar"
                style={{ background: character.color }}
              >
                {character.name[0]}
              </div>

              <div>
                <strong>{character.name}</strong>
                <p>{character.character_class}</p>
              </div>
            </div>
          ))}

          <h2 className="enemy-heading">Enemies</h2>

          {characters.filter(c => c.enemy).map(character => (
            <div key={character.id} className="character-card">
              <div
                className="avatar"
                style={{ background: character.color }}
              >
                !
              </div>
              <div>
                <strong>{character.name}</strong>
                <p>{character.character_class}</p>
              </div>
            </div>
          ))}

          <div className="instructions">
            <h3>How to move</h3>
            <p>1. Select a character.</p>
            <p>2. Click a square on the map.</p>
            <p>3. Watch them move!</p>
          </div>
        </aside>

        <section className="map-section">
          <div className="map-header">
            <div>
              <h1>The Forgotten Dungeon</h1>
              <p>20 × 15 Battle Grid</p>
            </div>
            <span>SESSION 001</span>
          </div>

          <div className="map-container">
            <div className="map-grid">
              {Array.from({ length: 15 }, (_, y) =>
                Array.from({ length: 20 }, (_, x) => {
                  const character = characters.find(
                    c => c.x === x && c.y === y
                  );

                  return (
                    <div
                      key={`${x}-${y}`}
                      className="cell"
                      onClick={() => handleCellClick(x, y)}
                    >
                      {character && (
                        <div
                          className={`token ${
                            character.enemy ? "enemy" : ""
                          }`}
                          style={{ "--token-color": character.color }}
                          title={`${character.name} - ${character.character_class}`}
                        >
                          {character.name[0]}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="map-footer">
            {selected !== null
              ? `Selected: ${
                  characters.find(c => c.id === selected)?.name
                }. Choose a destination.`
              : "Select a character from the sidebar to move it."}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
