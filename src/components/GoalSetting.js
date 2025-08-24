import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { toast } from 'react-toastify';

const GoalSetting = () => {
    const { currentUser, userProfile, updateUserProfile } = useAuth();
    const [goals, setGoals] = useState({
        30: { description: '', proofType: '', completed: false },
        60: { description: '', proofType: '', completed: false },
        90: { description: '', proofType: '', completed: false }
    });
    const [loading, setLoading] = useState(false);

    // Sample goal templates
    const goalTemplates = [
        {
            title: "Social Media Growth",
            goals: {
                30: { description: "Gain 1,000 followers on X/Twitter", proofType: "Screenshot of profile showing follower count" },
                60: { description: "Gain 5,000 followers on X/Twitter", proofType: "Screenshot of profile showing follower count" },
                90: { description: "Gain 10,000 followers on X/Twitter", proofType: "Screenshot of profile showing follower count" }
            }
        },
        {
            title: "Learning & Education",
            goals: {
                30: { description: "Complete 30 days of Python coding lessons", proofType: "Screenshot of course completion or certificate" },
                60: { description: "Complete 60 days of Python coding lessons", proofType: "Screenshot of course completion or certificate" },
                90: { description: "Complete 90 days of Python coding lessons", proofType: "Screenshot of course completion or certificate" }
            }
        },
        {
            title: "Fitness & Health",
            goals: {
                30: { description: "Work out for 30 consecutive days", proofType: "Photo/video of workout session" },
                60: { description: "Work out for 60 consecutive days", proofType: "Photo/video of workout session" },
                90: { description: "Work out for 90 consecutive days", proofType: "Photo/video of workout session" }
            }
        },
        {
            title: "Reading Challenge",
            goals: {
                30: { description: "Read 3 books in 30 days", proofType: "Photo of books or reading progress" },
                60: { description: "Read 6 books in 60 days", proofType: "Photo of books or reading progress" },
                90: { description: "Read 10 books in 90 days", proofType: "Photo of books or reading progress" }
            }
        }
    ];

    // Load existing goals
    useEffect(() => {
        const loadGoals = async () => {
            if (!currentUser) return;

            try {
                const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                if (userDoc.exists() && userDoc.data().goals) {
                    setGoals(userDoc.data().goals);
                }
            } catch (error) {
                console.error('Error loading goals:', error);
            }
        };

        loadGoals();
    }, [currentUser]);

    const handleGoalChange = (milestone, field, value) => {
        setGoals(prev => ({
            ...prev,
            [milestone]: {
                ...prev[milestone],
                [field]: value
            }
        }));
    };

    const handleTemplateSelect = (template) => {
        setGoals(template.goals);
        toast.success(`Applied ${template.title} template! 📋`);
    };

    const handleSaveGoals = async () => {
        if (!currentUser) return;

        setLoading(true);
        try {
            // Validate goals
            const milestones = [30, 60, 90];
            for (const milestone of milestones) {
                if (!goals[milestone].description.trim()) {
                    toast.error(`Please fill in your ${milestone}-day goal description`);
                    setLoading(false);
                    return;
                }
                if (!goals[milestone].proofType.trim()) {
                    toast.error(`Please specify proof type for ${milestone}-day goal`);
                    setLoading(false);
                    return;
                }
            }

            // Save to Firestore
            await updateUserProfile({ goals });
            toast.success('Goals saved successfully! 🎯');
        } catch (error) {
            toast.error('Error saving goals: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const renderGoalForm = (milestone) => (
        <div key={milestone} className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold mr-3 ${milestone === 30 ? 'bg-yellow-500' :
                        milestone === 60 ? 'bg-gray-400' : 'bg-yellow-600'
                    }`}>
                    {milestone === 30 ? '🥉' : milestone === 60 ? '🥈' : '🥇'}
                </div>
                <h3 className="text-lg font-semibold text-gray-900">
                    {milestone}-Day Goal
                </h3>
            </div>

            <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Goal Description (SMART Goal)
                    </label>
                    <textarea
                        value={goals[milestone].description}
                        onChange={(e) => handleGoalChange(milestone, 'description', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder={`e.g., Gain ${milestone === 30 ? '1,000' : milestone === 60 ? '5,000' : '10,000'} followers on X/Twitter`}
                        rows={3}
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        Proof Type Required
                    </label>
                    <input
                        type="text"
                        value={goals[milestone].proofType}
                        onChange={(e) => handleGoalChange(milestone, 'proofType', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Screenshot of profile showing follower count"
                    />
                </div>

                {goals[milestone].completed && (
                    <div className="bg-green-50 border border-green-200 rounded-md p-3">
                        <div className="flex items-center">
                            <span className="text-green-600 mr-2">✅</span>
                            <span className="text-green-800 font-medium">Goal completed!</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-lg shadow p-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    Set Your 90-Day Challenge Goals 🎯
                </h1>
                <p className="text-gray-600">
                    Define SMART goals for 30, 60, and 90-day milestones. Be specific about what proof you'll provide.
                </p>
            </div>

            {/* Goal Templates */}
            <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Quick Start Templates 📋
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {goalTemplates.map((template, index) => (
                        <button
                            key={index}
                            onClick={() => handleTemplateSelect(template)}
                            className="text-left p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors"
                        >
                            <h3 className="font-medium text-gray-900 mb-2">{template.title}</h3>
                            <p className="text-sm text-gray-600">
                                {template.goals[30].description.substring(0, 50)}...
                            </p>
                        </button>
                    ))}
                </div>
            </div>

            {/* Goal Forms */}
            <div className="space-y-6">
                {[30, 60, 90].map(renderGoalForm)}
            </div>

            {/* Save Button */}
            <div className="bg-white rounded-lg shadow p-6">
                <button
                    onClick={handleSaveGoals}
                    disabled={loading}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {loading ? 'Saving...' : 'Save Goals'}
                </button>
            </div>

            {/* Tips */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-blue-900 mb-3">💡 SMART Goal Tips</h3>
                <ul className="space-y-2 text-blue-800">
                    <li><strong>Specific:</strong> Be clear about what you want to achieve</li>
                    <li><strong>Measurable:</strong> Include numbers or metrics to track progress</li>
                    <li><strong>Achievable:</strong> Set realistic goals within your capabilities</li>
                    <li><strong>Relevant:</strong> Choose goals that matter to you</li>
                    <li><strong>Time-bound:</strong> Set clear deadlines (30/60/90 days)</li>
                </ul>
            </div>
        </div>
    );
};

export default GoalSetting;
