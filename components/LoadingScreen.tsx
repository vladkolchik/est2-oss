
import React, { useState, useEffect } from 'react';

const loadingMessages = [
    "Rerouting power...",
    "Calibrating Geiger counter...",
    "Consulting RobCo database...",
    "Loading V.A.T.S. probabilities...",
    "Splicing genes...",
    "Avoiding radroaches...",
    "Filtering wasteland radio...",
    "Compiling survival data..."
];

const LoadingScreen: React.FC = () => {
    const [message, setMessage] = useState(loadingMessages[0]);

    useEffect(() => {
        const interval = setInterval(() => {
            setMessage(loadingMessages[Math.floor(Math.random() * loadingMessages.length)]);
        }, 1500);
        return () => clearInterval(interval);
    }, []);


    return (
        <div className="pending-turn" role="status">{message}</div>
    );
};

export default LoadingScreen;
