import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Home, Mail, Github } from 'lucide-react';
import { motion, useScroll, useMotionValueEvent } from 'framer-motion';

function Navbar() {
    const [hidden, setHidden] = useState(false);
    const { scrollY } = useScroll();

    useMotionValueEvent(scrollY, "change", (latest) => {
        const previous = scrollY.getPrevious() ?? 0;
        // Hide when scrolling down, show when scrolling up
        // Only trigger after a small scroll threshold (e.g. 100px)
        if (latest > previous && latest > 100) {
            setHidden(true);
        } else {
            setHidden(false);
        }
    });

    return (
        <motion.nav
            className="navbar"
            variants={{
                visible: { y: 0, x: "-50%" },
                hidden: { y: "-150%", x: "-50%" }
            }}
            animate={hidden ? "hidden" : "visible"}
            transition={{ duration: 0.3, ease: "easeInOut" }}
        >
            <Link to="/" className="nav-logo">
                Laoshiren
            </Link>
            <div className="nav-links">
                <Link to="/" className="nav-link">
                    <Home size={20} className="nav-icon" />
                    <span>工坊</span>
                </Link>
                <Link to="/news" className="nav-link">
                    <Mail size={20} className="nav-icon" />
                    <span>火花笔记</span>
                </Link>
                <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="nav-link">
                    <Github size={20} className="nav-icon" />
                    <span>GitHub</span>
                </a>
            </div>
        </motion.nav>
    );
}

export default Navbar;
