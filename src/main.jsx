import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "framer-motion";
import { RotateCcw, Lightbulb, Trophy, Shuffle } from "lucide-react";
import "./style.css";

const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function Button({ children, variant = "default", className = "", ...props }) {
  return (
    <button className={`btn ${variant === "outline" ? "btn-outline" : "btn-default"} ${className}`} {...props}>
      {children}
    </button>
  );
}

function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function makeKey(r, c) {
  return `${r},${c}`;
}

function generatePath(size) {
  const total = size * size;
  const start = [Math.floor(Math.random() * size), Math.floor(Math.random() * size)];
  const visited = new Set([makeKey(start[0], start[1])]);
  const path = [start];

  function countOpenNeighbors(r, c) {
    return directions.filter(([dr, dc]) => {
      const nr = r + dr;
      const nc = c + dc;
      return nr >= 0 && nr < size && nc >= 0 && nc < size && !visited.has(makeKey(nr, nc));
    }).length;
  }

  function dfs(r, c) {
    if (path.length === total) return true;

    const candidates = shuffle(directions)
      .map(([dr, dc]) => [r + dr, c + dc])
      .filter(([nr, nc]) => nr >= 0 && nr < size && nc >= 0 && nc < size && !visited.has(makeKey(nr, nc)))
      .sort((a, b) => countOpenNeighbors(a[0], a[1]) - countOpenNeighbors(b[0], b[1]));

    for (const [nr, nc] of candidates) {
      visited.add(makeKey(nr, nc));
      path.push([nr, nc]);

      if (dfs(nr, nc)) return true;

      path.pop();
      visited.delete(makeKey(nr, nc));
    }

    return false;
  }

  return dfs(start[0], start[1]) ? path : null;
}

function generatePuzzle(size, startNumber = 8) {
  let path = null;
  let attempts = 0;

  while (!path && attempts < 80) {
    path = generatePath(size);
    attempts += 1;
  }

  if (!path) {
    path = [];
    for (let r = 0; r < size; r++) {
      const row = [...Array(size)].map((_, c) => [r, c]);
      if (r % 2 === 1) row.reverse();
      path.push(...row);
    }
  }

  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  path.forEach(([r, c], index) => {
    grid[r][c] = startNumber + index;
  });

  return {
    size,
    label: `${size}×${size} 자동 생성`,
    grid,
  };
}

function flatten(grid) {
  return grid.flat();
}

function getRange(grid) {
  const nums = flatten(grid).sort((a, b) => a - b);
  return { start: nums[0], end: nums[nums.length - 1], nums };
}

function sanitizeStartNumber(value) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return 1;
  return Math.max(1, Math.min(9999, parsed));
}

function App() {
  const [size, setSize] = useState(5);
  const [startInput, setStartInput] = useState("8");
  const [puzzle, setPuzzle] = useState(() => generatePuzzle(5, 8));
  const [selected, setSelected] = useState([]);
  const [wrong, setWrong] = useState(null);
  const [showHint, setShowHint] = useState(false);

  const { start, end } = useMemo(() => getRange(puzzle.grid), [puzzle]);
  const nextNumber = selected.length === 0 ? start : selected[selected.length - 1] + 1;
  const completed = selected.length === puzzle.size * puzzle.size;
  const previewStart = sanitizeStartNumber(startInput);
  const previewEnd = previewStart + size * size - 1;

  const reset = () => {
    setSelected([]);
    setWrong(null);
    setShowHint(false);
  };

  const makeNewPuzzle = (nextSize = size, nextStartInput = startInput) => {
    const cleanStart = sanitizeStartNumber(nextStartInput);
    setPuzzle(generatePuzzle(nextSize, cleanStart));
    setSize(nextSize);
    setStartInput(String(cleanStart));
    setSelected([]);
    setWrong(null);
    setShowHint(false);
  };

  const makeRandomStartPuzzle = () => {
    const randomStart = Math.floor(Math.random() * 900) + 1;
    makeNewPuzzle(size, String(randomStart));
  };

  const handleClick = (num) => {
    if (completed || selected.includes(num)) return;

    if (num === nextNumber) {
      setSelected((prev) => [...prev, num]);
      setWrong(null);
      return;
    }

    setWrong(num);
    window.setTimeout(() => setWrong(null), 450);
  };

  return (
    <div className="page">
      <main className="container">
        <header className="header">
          <p className="eyebrow">Number Maze</p>
          <h1>숫자 미로 찾기</h1>
          <p>시작 숫자를 직접 입력하고, 자동 생성된 숫자 미로를 순서대로 클릭해보세요.</p>
        </header>

        <section className="card control-card">
          <div className="control-layout">
            <div className="control-grid">
              <div>
                <p className="label">크기</p>
                <div className="button-row">
                  {[4, 5, 6].map((item) => (
                    <Button
                      key={item}
                      variant={size === item ? "default" : "outline"}
                      onClick={() => makeNewPuzzle(item, startInput)}
                    >
                      {item}×{item}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <p className="label">시작 숫자</p>
                <div className="button-row">
                  <input
                    type="number"
                    min="1"
                    max="9999"
                    value={startInput}
                    onChange={(event) => setStartInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") makeNewPuzzle(size, startInput);
                    }}
                    className="number-input"
                  />
                  <Button variant="outline" onClick={makeRandomStartPuzzle}>랜덤</Button>
                </div>
                <p className="range-text">생성 범위: {previewStart} ~ {previewEnd}</p>
              </div>
            </div>

            <div className="action-row">
              <Button onClick={() => makeNewPuzzle()}>
                <Shuffle size={16} /> 새 문제
              </Button>
              <Button variant="outline" onClick={() => setShowHint((v) => !v)}>
                <Lightbulb size={16} /> 힌트
              </Button>
              <Button variant="outline" onClick={reset}>
                <RotateCcw size={16} /> 다시
              </Button>
            </div>
          </div>
        </section>

        <section className="card game-card">
          <div className="game-top">
            <div>
              <p className="muted">현재 문제</p>
              <p className="title-line">{puzzle.label} · {start}~{end}</p>
            </div>
            <div className="next-box">
              <p className="muted">다음 숫자</p>
              <p>{completed ? "완료" : nextNumber}</p>
            </div>
          </div>

          <div className="maze" style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}>
            {puzzle.grid.flatMap((row) =>
              row.map((num) => {
                const isSelected = selected.includes(num);
                const isNext = showHint && num === nextNumber && !completed;
                const isWrong = wrong === num;

                return (
                  <motion.button
                    key={num}
                    whileTap={{ scale: 0.94 }}
                    animate={isWrong ? { x: [-4, 4, -3, 3, 0] } : { x: 0 }}
                    onClick={() => handleClick(num)}
                    className={[
                      "cell",
                      puzzle.size >= 6 ? "small-cell" : "",
                      isSelected ? "selected" : "",
                      isNext ? "hint" : "",
                      isWrong ? "wrong" : "",
                    ].join(" ")}
                  >
                    {num}
                  </motion.button>
                );
              })
            )}
          </div>

          <div className="progress-wrap">
            <div className="progress-label">
              <span>진행률</span>
              <span>{selected.length} / {puzzle.size * puzzle.size}</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${(selected.length / (puzzle.size * puzzle.size)) * 100}%` }} />
            </div>
          </div>

          {completed && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="success-box">
              <Trophy size={28} />
              <p className="success-title">성공!</p>
              <p>{start}부터 {end}까지 모두 찾았어요.</p>
            </motion.div>
          )}
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
