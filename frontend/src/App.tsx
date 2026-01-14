import { BrowserRouter as Router } from 'react-router-dom';
import Home from './pages/Home';

function App() {
    return (
        <Router>
            <div className="app-container">
                <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                    <Home />
                </main>
                <footer className="footer">
                    <p>© {new Date().getFullYear()} laoshiren.</p>
                </footer>
            </div>
        </Router>
    );
}

export default App;
