import React, { createContext, useContext, useState, useEffect } from 'react';
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    // Sign up function
    const signup = async (email, password, displayName) => {
        try {
            const { user } = await createUserWithEmailAndPassword(auth, email, password);

            // Update display name
            await updateProfile(user, { displayName });

            // Create user profile in Firestore
            const userProfile = {
                uid: user.uid,
                email: user.email,
                displayName: displayName,
                createdAt: new Date(),
                walletAddress: null,
                goals: [],
                streak: 0,
                totalDays: 0,
                completedDays: 0,
                nfts: []
            };

            await setDoc(doc(db, 'users', user.uid), userProfile);
            setUserProfile(userProfile);

            return user;
        } catch (error) {
            throw error;
        }
    };

    // Sign in function
    const signin = async (email, password) => {
        try {
            const { user } = await signInWithEmailAndPassword(auth, email, password);
            return user;
        } catch (error) {
            throw error;
        }
    };

    // Sign out function
    const signout = () => {
        return signOut(auth);
    };

    // Update user profile
    const updateUserProfile = async (updates) => {
        try {
            if (currentUser) {
                await setDoc(doc(db, 'users', currentUser.uid), updates, { merge: true });
                setUserProfile(prev => ({ ...prev, ...updates }));
            }
        } catch (error) {
            throw error;
        }
    };

    // Load user profile from Firestore
    const loadUserProfile = async (uid) => {
        try {
            const userDoc = await getDoc(doc(db, 'users', uid));
            if (userDoc.exists()) {
                setUserProfile(userDoc.data());
            }
        } catch (error) {
            console.error('Error loading user profile:', error);
        }
    };

    // Check if user is admin
    const isAdmin = () => {
        return currentUser?.email === 'admin@proofpath.com'; // Replace with your admin email
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setCurrentUser(user);
            if (user) {
                await loadUserProfile(user.uid);
            } else {
                setUserProfile(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const value = {
        currentUser,
        userProfile,
        signup,
        signin,
        signout,
        updateUserProfile,
        isAdmin,
        loading
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
