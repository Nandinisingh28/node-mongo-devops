const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    }
}, {
    timestamps: true
});

const Task = mongoose.model("Task", taskSchema);

let localTasks = [];

app.get("/health", (req, res) => {
    res.json({
        status: "healthy",
        application: "Task Manager",
        database: mongoose.connection.readyState === 1
            ? "MongoDB connected"
            : "In-memory mode"
    });
});

app.get("/api/tasks", async (req, res) => {
    try {
        const tasks = MONGO_URI
            ? await Task.find().sort({ createdAt: -1 })
            : localTasks;

        res.json(tasks);
    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

app.post("/api/tasks", async (req, res) => {
    try {
        const title = req.body.title?.trim();

        if (!title) {
            return res.status(400).json({
                error: "Task title is required"
            });
        }

        let task;

        if (MONGO_URI) {
            task = await Task.create({ title });
        } else {
            task = {
                _id: Date.now().toString(),
                title
            };

            localTasks.unshift(task);
        }

        res.status(201).json(task);

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

app.delete("/api/tasks/:id", async (req, res) => {
    try {
        if (MONGO_URI) {
            await Task.findByIdAndDelete(req.params.id);
        } else {
            localTasks = localTasks.filter(
                task => task._id !== req.params.id
            );
        }

        res.json({
            message: "Task deleted"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
});

async function startServer() {
    if (MONGO_URI) {
        await mongoose.connect(MONGO_URI);
        console.log("MongoDB connected successfully");
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Task Manager running on port ${PORT}`);
    });
}

startServer().catch(error => {
    console.error(error);
    process.exit(1);
});