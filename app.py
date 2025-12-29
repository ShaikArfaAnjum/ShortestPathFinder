"""
VignanRoute - Smart Campus Navigation System Backend
Implements Dijkstra's Algorithm for shortest path routing
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import heapq
from typing import Dict, List, Tuple, Optional

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend communication

class CampusGraph:
    """
    Graph representation of Vignan University campus using adjacency list.
    Each node represents a campus location, edges represent paths with distances.
    """
    
    def __init__(self):
        # Adjacency list: {node: [(neighbor, distance), ...]}
        self.graph: Dict[str, List[Tuple[str, float]]] = {}
        self.nodes: List[str] = []
        self._build_campus_graph()
    
    def add_edge(self, node1: str, node2: str, distance: float):
        """Add bidirectional edge between two nodes"""
        if node1 not in self.graph:
            self.graph[node1] = []
            self.nodes.append(node1)
        if node2 not in self.graph:
            self.graph[node2] = []
            self.nodes.append(node2)
        
        # Bidirectional edges
        self.graph[node1].append((node2, distance))
        self.graph[node2].append((node1, distance))
    
    def _build_campus_graph(self):
        """
        Build the campus graph based on realistic Vignan University layout.
        Distances are in meters (approximate).
        """
        
        # From Main Gate - Entry point
        self.add_edge("Main Gate", "A Block – Administrative Offices", 150)
        self.add_edge("Main Gate", "H Block", 180)
        self.add_edge("Main Gate", "Library", 200)
        
        # Library connections
        self.add_edge("Library", "Girls Hostels (Private)", 250)
        self.add_edge("Library", "MHP", 300)
        
        # A Block connections
        self.add_edge("A Block – Administrative Offices", "H Block", 120)
        self.add_edge("A Block – Administrative Offices", "Library", 180)
        
        # H Block connections
        self.add_edge("H Block", "MHP", 250)
        self.add_edge("H Block", "Library", 150)
        
        # MHP (Most Happening Place) - Central hub
        self.add_edge("MHP", "Zest", 100)
        self.add_edge("MHP", "N Block", 200)
        self.add_edge("MHP", "P Block – Pharmacy College", 280)
        
        # Zest connections
        self.add_edge("Zest", "N Block", 120)
        self.add_edge("Zest", "Boys Hostel", 180)
        
        # N Block connections
        self.add_edge("N Block", "Boys Hostel", 150)
        self.add_edge("N Block", "P Block – Pharmacy College", 200)
        self.add_edge("N Block", "U Block", 250)
        
        # Boys Hostel connections
        self.add_edge("Boys Hostel", "P Block – Pharmacy College", 220)
        
        # P Block connections
        self.add_edge("P Block – Pharmacy College", "U Block", 180)
        
        # U Block connections
        self.add_edge("U Block", "Ground", 150)
        self.add_edge("U Block", "I Block", 200)
        self.add_edge("U Block", "Convocation Hall", 300)
        
        # Ground connections
        self.add_edge("Ground", "I Block", 120)
        self.add_edge("Ground", "Convocation Hall", 250)
        
        # I Block connections
        self.add_edge("I Block", "Convocation Hall", 180)
        
        # Convocation Hall - Major landmark
        self.add_edge("Convocation Hall", "Girls Hostels (College)", 200)
        self.add_edge("Convocation Hall", "Guest House", 250)
        
        # Girls Hostels (College) connections
        self.add_edge("Girls Hostels (College)", "Guest House", 180)
        self.add_edge("Girls Hostels (College)", "Garden", 220)
        
        # Guest House connections
        self.add_edge("Guest House", "Garden", 150)
        self.add_edge("Guest House", "Exit Gate", 280)
        
        # Garden connections
        self.add_edge("Garden", "Exit Gate", 180)
        
        # Additional cross-connections for realism
        self.add_edge("Girls Hostels (Private)", "MHP", 200)
        self.add_edge("Ground", "Girls Hostels (College)", 300)
    
    def dijkstra(self, start: str, destination: str) -> Tuple[Optional[float], Optional[List[str]]]:
        """
        Dijkstra's Algorithm implementation using priority queue.
        
        Args:
            start: Starting node
            destination: Destination node
        
        Returns:
            Tuple of (shortest_distance, path)
            Returns (None, None) if no path exists
        """
        
        # Validate nodes
        if start not in self.graph or destination not in self.graph:
            return None, None
        
        # Initialize distances and previous nodes
        distances: Dict[str, float] = {node: float('infinity') for node in self.graph}
        distances[start] = 0
        previous: Dict[str, Optional[str]] = {node: None for node in self.graph}
        
        # Priority queue: (distance, node)
        pq = [(0, start)]
        visited = set()
        
        while pq:
            current_distance, current_node = heapq.heappop(pq)
            
            # Skip if already visited
            if current_node in visited:
                continue
            
            visited.add(current_node)
            
            # Found destination
            if current_node == destination:
                break
            
            # Skip if we've found a better path already
            if current_distance > distances[current_node]:
                continue
            
            # Check all neighbors
            for neighbor, weight in self.graph[current_node]:
                distance = current_distance + weight
                
                # Found shorter path
                if distance < distances[neighbor]:
                    distances[neighbor] = distance
                    previous[neighbor] = current_node
                    heapq.heappush(pq, (distance, neighbor))
        
        # Reconstruct path
        if distances[destination] == float('infinity'):
            return None, None
        
        path = []
        current = destination
        while current is not None:
            path.append(current)
            current = previous[current]
        path.reverse()
        
        return distances[destination], path

# Initialize campus graph
campus = CampusGraph()

@app.route('/api/locations', methods=['GET'])
def get_locations():
    """Get all campus locations"""
    return jsonify({
        'success': True,
        'locations': sorted(campus.nodes)
    })

@app.route('/api/shortest-path', methods=['POST'])
def shortest_path():
    """
    Calculate shortest path between two locations.
    
    Request JSON:
        {
            "start": "Main Gate",
            "destination": "Exit Gate"
        }
    
    Response JSON:
        {
            "success": true,
            "distance": 1250.5,
            "path": ["Main Gate", "Library", "..."],
            "steps": 8
        }
    """
    try:
        data = request.get_json()
        
        # Validate input
        if not data or 'start' not in data or 'destination' not in data:
            return jsonify({
                'success': False,
                'error': 'Missing start or destination'
            }), 400
        
        start = data['start']
        destination = data['destination']
        
        # Check if same location
        if start == destination:
            return jsonify({
                'success': False,
                'error': 'Start and destination are the same'
            }), 400
        
        # Calculate shortest path
        distance, path = campus.dijkstra(start, destination)
        
        if distance is None:
            return jsonify({
                'success': False,
                'error': 'No path found between locations'
            }), 404
        
        return jsonify({
            'success': True,
            'distance': round(distance, 2),
            'path': path,
            'steps': len(path) - 1
        })
    
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/api/graph', methods=['GET'])
def get_graph():
    """Get the complete graph structure for visualization"""
    edges = []
    seen = set()
    
    for node, neighbors in campus.graph.items():
        for neighbor, distance in neighbors:
            edge_id = tuple(sorted([node, neighbor]))
            if edge_id not in seen:
                edges.append({
                    'from': node,
                    'to': neighbor,
                    'distance': distance
                })
                seen.add(edge_id)
    
    return jsonify({
        'success': True,
        'nodes': campus.nodes,
        'edges': edges
    })

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'service': 'VignanRoute Backend',
        'version': '1.0.0'
    })

if __name__ == '__main__':
    print("🚀 VignanRoute Backend Server Starting...")
    print("📍 Campus Graph Initialized with {} locations".format(len(campus.nodes)))
    print("🌐 Server running on http://localhost:5000")
    app.run(debug=True, host='0.0.0.0', port=5000)
