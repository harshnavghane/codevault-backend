const mongoose = require("mongoose");
const Repository = require("../models/repoModel");
const User = require("../models/userModel");
const Issue = require("../models/issueModel");

// ================= CREATE REPOSITORY =================
async function createRepository(req, res) {
    const { owner, name, issues, content, description, visibility } = req.body;

    try {
        if (!name) {
            return res.status(400).json({ error: "Repository name is required!" });
        }

        if (!mongoose.Types.ObjectId.isValid(owner)) {
            return res.status(400).json({ error: "Invalid User ID!" });
        }

        const newRepository = new Repository({
            name,
            description,
            visibility,
            owner,
            content,
            issues,
        });

        const result = await newRepository.save();

        res.status(201).json({
            message: "Repository created!",
            repositoryID: result._id,
        });

    } catch (err) {
        console.error("Error during repository creation:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}


// ================= GET ALL REPOSITORIES =================
async function getAllRepositories(req, res) {
    try {
        const repositories = await Repository.find({})
            .populate("owner")
            .populate("issues");

        res.json(repositories);

    } catch (err) {
        console.error("Error during fetching repositories:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}

async function fetchRepositoryById(req, res) {
    const { id } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: "Invalid repository ID!" });
        }

        const repository = await Repository.findById(id)
            .populate("owner", "username")
            .populate("issues");

        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        // 🔥 Increment views safely
        repository.views = (repository.views || 0) + 1;
        await repository.save();

        res.json(repository);

    } catch (err) {
        console.error("Error during fetching repository:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}


// ================= GET REPOSITORY BY NAME =================
async function fetchRepositoryByName(req, res) {
    const { name } = req.params;

    try {
        const repository = await Repository.find({ name })
            .populate("owner")
            .populate("issues");

        res.json(repository);

    } catch (err) {
        console.error("Error during fetching repository:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}


// ================= GET USER REPOSITORIES =================
async function fetchRepositoriesForCurrentUser(req, res) {
    const { userID } = req.params;

    try {
        if (!mongoose.Types.ObjectId.isValid(userID)) {
            return res.status(400).json({ error: "Invalid User ID!" });
        }

        const repositories = await Repository.find({ owner: userID });

        // IMPORTANT: Always return array (never 404 for empty)
        res.json({
            message: "Repositories fetched successfully",
            repositories: repositories || []
        });

    } catch (err) {
        console.error("Error during fetching user repositories:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}


// ================= UPDATE REPOSITORY =================
async function updateRepositoryById(req, res) {
    const { id } = req.params;
    const { content, description } = req.body;

    try {
        const repository = await Repository.findById(id);

        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        if (content) repository.content.push(content);
        if (description) repository.description = description;

        const updatedRepository = await repository.save();

        res.json({
            message: "Repository updated successfully!",
            repository: updatedRepository,
        });

    } catch (err) {
        console.error("Error during updating repository:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}


// ================= TOGGLE VISIBILITY =================
async function toggleVisibilityById(req, res) {
    const { id } = req.params;

    try {
        const repository = await Repository.findById(id);

        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        repository.visibility = !repository.visibility;

        const updatedRepository = await repository.save();

        res.json({
            message: "Repository visibility toggled successfully!",
            repository: updatedRepository,
        });

    } catch (err) {
        console.error("Error during toggling visibility:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}


// ================= DELETE REPOSITORY =================
async function deleteRepositoryById(req, res) {
    const { id } = req.params;

    try {
        const repository = await Repository.findByIdAndDelete(id);

        if (!repository) {
            return res.status(404).json({ error: "Repository not found!" });
        }

        res.json({ message: "Repository deleted successfully!" });

    } catch (err) {
        console.error("Error during deleting repository:", err.message);
        res.status(500).json({ error: "Server error" });
    }
}


// ================= TOGGLE STAR =================
async function toggleStarRepo(req, res) {
    const repoID = req.params.id;
    const userID = req.user.id;

    try {
        const user = await User.findById(userID);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const alreadyStarred = user.starRepos.includes(repoID);

        if (alreadyStarred) {
            user.starRepos.pull(repoID);
        } else {
            user.starRepos.push(repoID);
        }

        await user.save();

        res.json({ message: alreadyStarred ? "Unstarred" : "Starred" });

    } catch (err) {
        console.error("Error toggling star:", err.message);
        res.status(500).json({ message: "Error toggling star" });
    }
}
async function getStarredRepositories(req, res) {
    try {
        const userID = req.user.id;

        const user = await User.findById(userID).populate("starRepos");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({ starredRepositories: user.starRepos });

    } catch (err) {
        console.error("Error fetching starred repos:", err.message);
        res.status(500).json({ message: "Server error" });
    }
}

async function getTrendingRepos(req, res) {
    try {
        const repos = await Repository.find();

        const rankedRepos = repos.map(repo => {
            const stars = repo.stars ? repo.stars.length : 0;
            const views = repo.views || 0;
            const score = (stars * 3) + views;

            return {
                ...repo._doc,
                score
            };
        });

        rankedRepos.sort((a, b) => b.score - a.score);

        res.json(rankedRepos);

    } catch (err) {
        console.error("Error fetching trending repos:", err.message);
        res.status(500).json({ message: "Error fetching trending repos" });
    }
}

const uploadFileToRepo = async(req, res) => {
    try {
        const repo = await Repository.findById(req.params.repoId);

        if (!repo) {
            return res.status(404).json({ error: "Repo not found" });
        }

        // repo.file = req.file.filename;
        repo.files.push({
            filename: req.file.filename
        });
        await repo.save();

        res.json({
            message: "File uploaded successfully",
            file: req.file.filename,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Upload failed" });
    }
};

// const getRepoVersions = async(req, res) => {
//     try {
//         const repo = await Repository.findById(req.params.repoId);

//         if (!repo) {
//             return res.status(404).json({ error: "Repo not found" });
//         }

//         res.json(repo.files);

//     } catch (err) {
//         res.status(500).json({ error: "Failed to fetch versions" });
//     }
// };

// exports.getRepoVersions = async(req, res) => {
//     try {
//         const repo = await Repository.findById(req.params.repoId);

//         if (!repo) {
//             return res.status(404).json({ error: "Repo not found" });
//         }

//         res.json(repo.files || []);
//     } catch (error) {
//         console.error(error); // 👈 ADD THIS
//         res.status(500).json({ error: "Failed to fetch versions" });
//     }
// };

const getRepoVersions = async(req, res) => {
    try {
        const repo = await Repository.findById(req.params.repoId);

        if (!repo) {
            return res.status(404).json({ error: "Repo not found" });
        }

        res.json(repo.files || []);
    } catch (error) {
        console.error("REAL ERROR:", error); // 👈 ADD THIS
        res.status(500).json({ error: error.message }); // 👈 CHANGE THIS
    }
};

const revertVersion = async(req, res) => {
    try {
        const { repoId, versionIndex } = req.params;
        const repo = await Repository.findById(repoId);

        if (!repo) {
            return res.status(404).json({ error: "Repo not found" });
        }

        const version = repo.files[versionIndex];

        if (!version) {
            return res.status(400).json({ error: "Invalid version" });
        }

        repo.files.push({
            filename: version.filename
        });

        await repo.save();

        res.json({ message: "Reverted successfully" });

    } catch (err) {
        res.status(500).json({ error: "Revert failed" });
    }
};

module.exports = {
    createRepository,
    getAllRepositories,
    fetchRepositoryById,
    fetchRepositoryByName,
    fetchRepositoriesForCurrentUser,
    updateRepositoryById,
    toggleVisibilityById,
    deleteRepositoryById,
    getStarredRepositories,
    toggleStarRepo,
    getTrendingRepos,
    uploadFileToRepo,
    getRepoVersions,
    revertVersion
};