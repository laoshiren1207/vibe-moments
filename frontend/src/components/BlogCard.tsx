import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, ArrowRight, Star } from 'lucide-react';

interface Post {
    id: number;
    title: string;
    body: string;
}

interface BlogCardProps {
    post: Post;
}

function BlogCard({ post }: BlogCardProps) {
    return (
        <motion.div
            className="blog-card"
            whileHover={{
                y: -10,
                rotate: 1,
                transition: { type: "spring", stiffness: 300, damping: 10 }
            }}
            whileTap={{ scale: 0.95 }}
        >
            <div className="blog-card-content">
                <div className="blog-card-meta">
                    <span className="blog-card-date">
                        <Calendar size={14} />
                        2026-01-05
                    </span>
                    <span className="blog-category">火花笔记</span>
                </div>
                <h2 className="blog-card-title">
                    <Star size={18} className="inline-icon" fill="currentColor" /> {post.title}
                </h2>
                <p className="blog-card-excerpt">
                    {post.body.substring(0, 80)}...
                </p>
                <Link to={`/post/${post.id}`} className="read-more">
                    去看看！
                    <ArrowRight size={18} />
                </Link>
            </div>
        </motion.div>
    );
}

export default BlogCard;
