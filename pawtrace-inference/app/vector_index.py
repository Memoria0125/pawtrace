import faiss
import numpy as np


class VectorIndex:
    def __init__(self, dimension):
        self.dimension = dimension
        self.rebuild({})

    def _normalize(self, vectors):
        rows = np.array(vectors, dtype=np.float32, order="C")
        if rows.ndim != 2 or rows.shape[1] != self.dimension:
            raise ValueError(f"Vectors must have dimension {self.dimension}")
        norms = np.linalg.norm(rows, axis=1)
        if not np.isfinite(norms).all() or (norms == 0).any():
            raise ValueError("Vectors must have finite, nonzero norms")
        faiss.normalize_L2(rows)
        return rows

    def rebuild(self, entries):
        ids = list(entries)
        index = faiss.IndexFlatIP(self.dimension)
        if ids:
            index.add(self._normalize(list(entries.values())))
        self._state = (ids, index)

    def search(self, vector, k):
        ids, index = self._state
        query = self._normalize([vector])
        if k < 1:
            raise ValueError("k must be positive")
        if not ids:
            return []
        distances, positions = index.search(query, min(k, len(ids)))
        return [
            {"id": ids[position], "similarity": float(score)}
            for score, position in zip(distances[0], positions[0])
        ]
