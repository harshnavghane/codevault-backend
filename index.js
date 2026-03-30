const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const mainRouter = require("./routes/main.router");

const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");

const { initRepo } = require("./controllers/init");
const { addRepo } = require("./controllers/add");
const { commitRepo } = require("./controllers/commit");
const { pushRepo } = require("./controllers/push");
const { pullRepo } = require("./controllers/pull");
const { revertRepo } = require("./controllers/revert");

dotenv.config();

/* ==============================
   CLI COMMANDS
============================== */

yargs(hideBin(process.argv))
    .command("start", "Starts a new server", {}, startServer)
    .command("init", "Initialise a new repository", {}, initRepo)
    .command(
        "add <file>",
        "Add a file to the repository",
        (yargs) => {
            yargs.positional("file", {
                describe: "File to add to the staging area",
                type: "string",
            });
        },
        (argv) => addRepo(argv.file)
    )
    .command(
        "commit <message>",
        "Commit the staged files",
        (yargs) => {
            yargs.positional("message", {
                describe: "Commit message",
                type: "string",
            });
        },
        (argv) => commitRepo(argv.message)
    )
    .command("push", "Push commits to S3", {}, pushRepo)
    .command("pull", "Pull commits from S3", {}, pullRepo)
    .command(
        "revert <commitID>",
        "Revert to a specific commit",
        (yargs) => {
            yargs.positional("commitID", {
                describe: "Commit ID to revert to",
                type: "string",
            });
        },
        (argv) => revertRepo(argv.commitID)
    )
    .demandCommand(1, "You need at least one command")
    .help().argv;

/* ==============================
   SERVER FUNCTION
============================== */

async function startServer() {
    const app = express();
    const port = process.env.PORT || 3000;

    // Middlewares
    app.use(cors({ origin: "*" }));
    app.use(bodyParser.json());
    app.use(express.json());
    app.use("/uploads", express.static("uploads"));

    app.use(express.static(path.join(__dirname, "public")));
    app.get("/", (req, res) => {
        res.sendFile(path.join(__dirname, "public", "index.html"));
    });

    app.use("/", mainRouter);

    /* ==============================
       MONGODB CONNECTION
    ============================== */

    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI not found in .env");
        }

        await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 5000, // fail fast if network issue
        });

        console.log("✅ MongoDB connected successfully!");
    } catch (error) {
        console.error("❌ MongoDB connection failed:");
        console.error(error.message);
        process.exit(1); // stop server if DB fails
    }

    mongoose.connection.on("disconnected", () => {
        console.log("⚠️ MongoDB disconnected!");
    });

    mongoose.connection.on("error", (err) => {
        console.error("MongoDB error:", err);
    });

    /* ==============================
       SOCKET.IO
    ============================== */

    const httpServer = http.createServer(app);

    const io = new Server(httpServer, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
        },
    });

    io.on("connection", (socket) => {
        console.log("🟢 User connected:", socket.id);

        socket.on("joinRoom", (userID) => {
            console.log("User joined room:", userID);
            socket.join(userID);
        });

        socket.on("disconnect", () => {
            console.log("🔴 User disconnected:", socket.id);
        });
    });

    //    START SERVER

    httpServer.listen(port, () => {
        console.log(`🚀 Server running on PORT ${port}`);
    });
}