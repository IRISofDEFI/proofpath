import React, { useState, useEffect } from 'react';
import Calendar from 'react-calendar';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { toast } from 'react-toastify';
import GoalSetting from './GoalSetting';
import DailyTask from './DailyTask';
import Profile from './Profile';
import MilestoneSubmission from './MilestoneSubmission';

const Dashboard = () => {
    const { currentUser, userProfile, updateUserProfile } = useAuth();
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [dailyProofs, setDailyProofs] = useState({});
    const [currentView, setCurrentView] = useState('dashboard');
    const [loading, setLoading] = useState(false);

    // Calculate challenge start date (90 days ago from today)
    const challengeStartDate = new Date();
    challengeStartDate.setDate(challengeStartDate.getDate() - 90);

    // Load daily proofs from Firestore
    useEffect(() => {
        const loadDailyProofs = async () => {
            if (!currentUser) return;

            try {
                const proofsRef = collection(db, 'dailyProofs');
                const q = query(proofsRef, where('userId', '==', currentUser.uid));
                const querySnapshot = await getDocs(q);

                const proofs = {};
                querySnapshot.forEach((doc) => {
                    const data = doc.data();
                    proofs[data.date] = data;
                });

                setDailyProofs(proofs);
            } catch (error) {
                console.error('Error loading daily proofs:', error);
            }
        };

        loadDailyProofs();
    }, [currentUser]);

    // Calculate streak and progress
    const calculateStats = () => {
        const today = new Date();
        const startDate = new Date(challengeStartDate);
        let streak = 0;
        let completedDays = 0;
        let totalDays = 0;

        for (let d = new Date(startDate); d <= today; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0];
            totalDays++;

            if (dailyProofs[dateStr]) {
                completedDays++;
                if (d.getDate() === today.getDate() && d.getMonth() === today.getMonth()) {
                    // Today is completed, continue streak
                    streak = 1;
                } else {
                    streak++;
                }
            } else if (d < today) {
                // Past day with no proof, reset streak
                streak = 0;
            }
        }

        return {
            streak,
            completedDays,
            totalDays,
            progress: totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0
        };
    };

    const stats = calculateStats();

    // Handle calendar tile content
    const tileContent = ({ date, view }) => {
        if (view === 'month') {
            const dateStr = date.toISOString().split('T')[0];
            const proof = dailyProofs[dateStr];

            if (proof) {
                return <div className="day-completed">✓</div>;
            } else if (date < new Date() && date >= challengeStartDate) {
                return <div className="day-missed">✗</div>;
            }
        }
        return null;
    };

    // Handle calendar tile class names
    const tileClassName = ({ date, view }) => {
        if (view === 'month') {
            const dateStr = date.toISOString().split('T')[0];
            const proof = dailyProofs[dateStr];

            if (proof) {
                return 'day-completed';
            } else if (date < new Date() && date >= challengeStartDate) {
                return 'day-missed';
            } else if (date.toDateString() === new Date().toDateString()) {
                return 'day-pending';
            }
        }
        return null;
    };

    const renderDashboard = () => (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-lg shadow p-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    Welcome back, {userProfile?.displayName}! 🏆
                </h1>
                <p className="text-gray-600">
                    Track your 90-day challenge progress and earn NFT rewards
                </p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-3xl font-bold text-blue-600">{stats.streak}</div>
                    <div className="text-sm text-gray-600">Day Streak 🔥</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-3xl font-bold text-green-600">{stats.completedDays}</div>
                    <div className="text-sm text-gray-600">Days Completed ✅</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-3xl font-bold text-purple-600">{stats.totalDays}</div>
                    <div className="text-sm text-gray-600">Total Days 📅</div>
                </div>
                <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-3xl font-bold text-orange-600">{stats.progress}%</div>
                    <div className="text-sm text-gray-600">Progress 📊</div>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Overall Progress</span>
                    <span className="text-sm font-medium text-gray-700">{stats.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-2.5 rounded-full transition-all duration-300"
                        style={{ width: `${stats.progress}%` }}
                    ></div>
                </div>
            </div>

            {/* Calendar */}
            <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">90-Day Challenge Calendar</h2>
                <Calendar
                    onChange={setSelectedDate}
                    value={selectedDate}
                    tileContent={tileContent}
                    tileClassName={tileClassName}
                    maxDate={new Date()}
                    minDate={challengeStartDate}
                    className="w-full"
                />
                <div className="mt-4 flex flex-wrap gap-4 text-sm">
                    <div className="flex items-center">
                        <div className="w-4 h-4 bg-green-500 rounded mr-2"></div>
                        <span>Completed</span>
                    </div>
                    <div className="flex items-center">
                        <div className="w-4 h-4 bg-red-500 rounded mr-2"></div>
                        <span>Missed</span>
                    </div>
                    <div className="flex items-center">
                        <div className="w-4 h-4 bg-yellow-500 rounded mr-2"></div>
                        <span>Today</span>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navigation */}
            <nav className="bg-white shadow-sm border-b">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center">
                            <h1 className="text-xl font-bold text-gray-900">🏆 ProofPath</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <button
                                onClick={() => setCurrentView('dashboard')}
                                className={`px-3 py-2 rounded-md text-sm font-medium ${currentView === 'dashboard'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                Dashboard
                            </button>
                            <button
                                onClick={() => setCurrentView('goals')}
                                className={`px-3 py-2 rounded-md text-sm font-medium ${currentView === 'goals'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                Goals
                            </button>
                            <button
                                onClick={() => setCurrentView('daily')}
                                className={`px-3 py-2 rounded-md text-sm font-medium ${currentView === 'daily'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                Daily Task
                            </button>
                            <button
                                onClick={() => setCurrentView('milestone')}
                                className={`px-3 py-2 rounded-md text-sm font-medium ${currentView === 'milestone'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                Milestones
                            </button>
                            <button
                                onClick={() => setCurrentView('profile')}
                                className={`px-3 py-2 rounded-md text-sm font-medium ${currentView === 'profile'
                                        ? 'bg-blue-100 text-blue-700'
                                        : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                Profile
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {currentView === 'dashboard' && renderDashboard()}
                {currentView === 'goals' && <GoalSetting />}
                {currentView === 'daily' && <DailyTask />}
                {currentView === 'milestone' && <MilestoneSubmission />}
                {currentView === 'profile' && <Profile />}
            </div>
        </div>
    );
};

export default Dashboard;
