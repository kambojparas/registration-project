require("dotenv").config();

const express = require("express");
const path = require("path");
const { MongoClient } = require("mongodb");
const bcrypt = require("bcrypt");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;

const app = express();


// ======================================
// Middleware
// ======================================

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

app.set("trust proxy", 1);

app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI,
        collectionName: "sessions"
    }),

    cookie: {
        maxAge: 1000 * 60 * 60,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax"
    }
}));

app.get("/profile.html", requireLoginPage, (req, res) => {

    res.sendFile(
        path.join(__dirname, "public", "profile.html")
    );

});


// ======================================
// MongoDB
// ======================================
const mongoURL = process.env.MONGODB_URI;

const client = new MongoClient(mongoURL);

let db;


// ======================================
// Connect MongoDB
// ======================================

async function connectDatabase() {
    try {

        await client.connect();

        console.log("MongoDB Connected Successfully");

        db = client.db("RegistrationDB");

        console.log("Database: RegistrationDB");

    } catch (error) {

        console.log("MongoDB Connection Error:", error);

        process.exit(1);
    }
}


connectDatabase();


// ======================================
// Registration
// ======================================

app.post("/register", async (req, res) => {

    try {

        console.log("Registration Request Received");


        // ----------------------------------
        // 1. Get data
        // ----------------------------------

        const {
            name,
            email,
            phone,
            dob,
            gender,
            password,
            confirmPassword
        } = req.body;

        const cleanName = name?.trim();

        const cleanEmail = email?.trim().toLowerCase();

        const cleanPhone = phone?.trim();


        // ----------------------------------
        // 2. Required fields
        // ----------------------------------

        if (
            !name ||
            !email ||
            !phone ||
            !dob ||
            !gender ||
            !password ||
            !confirmPassword
        ) {

            return res.status(400).json({

                success: false,

                message: "All fields are required"

            });

        }


        // ----------------------------------
        // 3. Name validation
        // ----------------------------------

        if (cleanName.length < 3) {

            return res.status(400).json({

                success: false,

                message: "Name must contain at least 3 characters"

            });

        }


        // ----------------------------------
        // 4. Email validation
        // ----------------------------------

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


        if (!emailPattern.test(cleanEmail)) {

            return res.status(400).json({

                success: false,

                message: "Please enter a valid email"

            });

        }


        // ----------------------------------
        // 5. Phone validation
        // ----------------------------------

        const phonePattern = /^[0-9]{10}$/;


        if (!phonePattern.test(cleanPhone)) {

            return res.status(400).json({

                success: false,

                message: "Phone number must contain 10 digits"

            });

        }


        // ----------------------------------
        // 6. Password validation
        // ----------------------------------

        const passwordPattern =
                    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;


            if (!passwordPattern.test(password)) {

                        return res.status(400).json({

                            success: false,

                    message:
            "Password must contain at least 8 characters, one uppercase, one lowercase, one number and one special character"

            });

        }


        // ----------------------------------
        // 7. Confirm password
        // ----------------------------------

        if (password !== confirmPassword) {

            return res.status(400).json({

                success: false,

                message: "Passwords do not match"

            });

        }


        // ----------------------------------
        // 8. MongoDB collection
        // ----------------------------------

        const collection = db.collection("users");


        // ----------------------------------
        // 9. Duplicate email check
        // ----------------------------------

        const existingUser =
            await collection.findOne({ email: cleanEmail });


        if (existingUser) {

            return res.status(409).json({

                success: false,

                message: "Email already registered"

            });

        }


        // ----------------------------------
        // 10. Password Hash
        // ----------------------------------

        const hashedPassword =
            await bcrypt.hash(password, 10);


        // ----------------------------------
        // 11. User object
        // ----------------------------------

        const userData = {

            name: cleanName,

            email: cleanEmail,

            phone: cleanPhone,

            dob: dob,

            gender: gender,

            password: hashedPassword,

            createdAt: new Date()

        };


        // ----------------------------------
        // 12. Insert MongoDB
        // ----------------------------------

        const result =
            await collection.insertOne(userData);


        console.log(
            "User Inserted:",
            result.insertedId
        );


        // ----------------------------------
        // 13. Success response
        // ----------------------------------

        res.status(201).json({

            success: true,

            message: "Registration Successful"

        });


    } catch (error) {

        console.log("Registration Error:", error);


        res.status(500).json({

            success: false,

            message: "Internal Server Error"

        });

    }

});

app.post("/login", async (req, res) => {

    try {

        const {
            email,
            password
        } = req.body;


        // Required fields
        if (!email || !password) {

            return res.status(400).json({

                success: false,

                message: "Email and password are required"

            });

        }


        const collection =
            db.collection("users");


        // User find
        const user =
            await collection.findOne({
                email: email
            });


        if (!user) {

            return res.status(401).json({

                success: false,

                message: "Invalid email or password"

            });

        }


        // Password compare
        const passwordMatch =
            await bcrypt.compare(
                password,
                user.password
            );


        if (!passwordMatch) {

            return res.status(401).json({

                success: false,

                message: "Invalid email or password"

            });

        }


        // Session create
        req.session.userId =
            user._id.toString();


        res.json({

            success: true,

            message: "Login successful"

        });


    } catch (error) {

        console.log("Login Error:", error);


        res.status(500).json({

            success: false,

            message: "Server error"

        });

    }

});


function isLoggedIn(req, res, next) {

    if (!req.session.userId) {

        return res.status(401).json({

            success: false,

            message: "Please login first"

        });

    }

    next();

}

function requireLoginPage(req, res, next) {

    console.log("SESSION:", req.session);

    if (!req.session || !req.session.userId) {
        return res.redirect("/login.html");
    }

    next();
}

app.get("/profile", isLoggedIn, async (req, res) => {

    try {

        const { ObjectId } = require("mongodb");

        const collection = db.collection("users");

        const user = await collection.findOne({

            _id: new ObjectId(req.session.userId)

        });


        if (!user) {

            return res.status(404).json({

                success: false,
                message: "User not found"

            });

        }


        res.json({

            success: true,

            user: {

                name: user.name,

                email: user.email,

                phone: user.phone,

                dob: user.dob,

                gender: user.gender

            }

        });


    } catch (error) {

        console.log("Profile Error:", error);

        res.status(500).json({

            success: false,
            message: "Server error"

        });

    }

});

app.get("/search", isLoggedIn, async (req, res) => {

    try {

        const search =
            req.query.q;


        if (!search) {

            return res.status(400).json({

                success: false,

                message: "Search value required"

            });

        }


        const collection =
            db.collection("users");


        const users =
            await collection.find({

                $or: [

                    {
                        name: {
                            $regex: search,
                            $options: "i"
                        }
                    },

                    {
                        email: {
                            $regex: search,
                            $options: "i"
                        }
                    }

                ]

            })
            .project({

                password: 0

            })
            .toArray();


        res.json({

            success: true,

            users: users

        });


    } catch (error) {

        console.log(error);


        res.status(500).json({

            success: false,

            message: "Search failed"

        });

    }

});

app.put("/profile", isLoggedIn, async (req, res) => {

    try {

        const { name, phone } = req.body;


        if (!name || !phone) {

            return res.status(400).json({

                success: false,
                message: "Name and phone are required"

            });

        }


        if (name.length < 3) {

            return res.status(400).json({

                success: false,
                message: "Name must contain at least 3 characters"

            });

        }


        if (!/^[0-9]{10}$/.test(phone)) {

            return res.status(400).json({

                success: false,
                message: "Phone must contain 10 digits"

            });

        }


        const { ObjectId } = require("mongodb");

        const collection = db.collection("users");


        await collection.updateOne(

            {
                _id: new ObjectId(req.session.userId)
            },

            {
                $set: {

                    name: name,

                    phone: phone,

                    updatedAt: new Date()

                }
            }

        );


        res.json({

            success: true,

            message: "Profile updated successfully"

        });


    } catch (error) {

        console.log("Update Error:", error);

        res.status(500).json({

            success: false,
            message: "Update failed"

        });

    }

});


// ==================================
// CHANGE PASSWORD
// ==================================

app.put(
    "/change-password",
    isLoggedIn,
    async (req, res) => {

        try {

            const {
                currentPassword,
                newPassword,
                confirmNewPassword
            } = req.body;


            // =========================
            // REQUIRED
            // =========================

            if (
                !currentPassword ||
                !newPassword ||
                !confirmNewPassword
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "All password fields are required"

                });

            }


            // =========================
            // CONFIRM PASSWORD
            // =========================

            if (
                newPassword !==
                confirmNewPassword
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "New passwords do not match"

                });

            }


            // =========================
            // PASSWORD STRENGTH
            // =========================

            const passwordPattern =
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;


            if (
                !passwordPattern.test(
                    newPassword
                )
            ) {

                return res.status(400).json({

                    success: false,

                    message:
                        "Password must contain at least 8 characters, one uppercase, one lowercase, one number and one special character"

                });

            }


            // =========================
            // MONGODB
            // =========================

            const {
                ObjectId
            } = require("mongodb");


            const collection =
                db.collection("users");


            const user =
                await collection.findOne({

                    _id:
                        new ObjectId(
                            req.session.userId
                        )

                });


            if (!user) {

                return res.status(404).json({

                    success: false,

                    message:
                        "User not found"

                });

            }


            // =========================
            // CHECK CURRENT PASSWORD
            // =========================

            const passwordMatch =
                await bcrypt.compare(

                    currentPassword,

                    user.password

                );


            if (!passwordMatch) {

                return res.status(401).json({

                    success: false,

                    message:
                        "Current password is incorrect"

                });

            }


            // =========================
            // PREVENT SAME PASSWORD
            // =========================

            const samePassword =
                await bcrypt.compare(

                    newPassword,

                    user.password

                );


            if (samePassword) {

                return res.status(400).json({

                    success: false,

                    message:
                        "New password must be different from current password"

                });

            }


            // =========================
            // HASH NEW PASSWORD
            // =========================

            const hashedPassword =
                await bcrypt.hash(

                    newPassword,

                    10

                );


            // =========================
            // UPDATE
            // =========================

            await collection.updateOne(

                {
                    _id:
                        new ObjectId(
                            req.session.userId
                        )
                },

                {
                    $set: {

                        password:
                            hashedPassword,

                        updatedAt:
                            new Date()

                    }
                }

            );


            // =========================
            // SUCCESS
            // =========================

            res.json({

                success: true,

                message:
                    "Password changed successfully"

            });


        } catch (error) {

            console.log(
                "Change Password Error:",
                error
            );


            res.status(500).json({

                success: false,

                message:
                    "Password change failed"

            });

        }

    }
);

app.delete("/profile", isLoggedIn, async (req, res) => {

    try {

        const { ObjectId } = require("mongodb");

        const collection = db.collection("users");


        const result = await collection.deleteOne({

            _id: new ObjectId(req.session.userId)

        });


        if (result.deletedCount === 0) {

            return res.status(404).json({

                success: false,
                message: "User not found"

            });

        }


        req.session.destroy(() => {

            res.json({

                success: true,

                message: "Account deleted successfully"

            });

        });


    } catch (error) {

        console.log("Delete Error:", error);

        res.status(500).json({

            success: false,
            message: "Delete failed"

        });

    }

});

app.post("/logout", (req, res) => {

    req.session.destroy((error) => {

        if (error) {

            return res.status(500).json({

                success: false,

                message: "Logout failed"

            });

        }


        res.json({

            success: true,

            message: "Logout successful"

        });

    });

});


// ======================================
// Server
// ======================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});