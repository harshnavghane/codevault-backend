const express = require("express");
const repoController = require("../controllers/repoController");
const auth = require("../middleware/auth");
const upload = require("../middleware/uploads"); ///////////////////////////////////

const repoRouter = express.Router();

repoRouter.post("/repo/create", repoController.createRepository);

repoRouter.get("/repo/trending", repoController.getTrendingRepos);
repoRouter.get("/repo/all", repoController.getAllRepositories);
repoRouter.get("/repo/starred", auth, repoController.getStarredRepositories);

repoRouter.get("/repo/name/:name", repoController.fetchRepositoryByName);
repoRouter.get("/repo/user/:userID", auth, repoController.fetchRepositoriesForCurrentUser);

repoRouter.get("/repo/:id", repoController.fetchRepositoryById);

repoRouter.put("/repo/update/:id", repoController.updateRepositoryById);
repoRouter.delete("/repo/delete/:id", repoController.deleteRepositoryById);
repoRouter.patch("/repo/toggle/:id", repoController.toggleVisibilityById);
repoRouter.patch("/repo/star/:id", auth, repoController.toggleStarRepo);
repoRouter.post("/repo/upload/:repoId", auth, upload.single("file"), repoController.uploadFileToRepo);
repoRouter.get("/repo/versions/:repoId", auth, repoController.getRepoVersions);
repoRouter.patch("/repo/revert/:repoId/:versionIndex", auth, repoController.revertVersion);

module.exports = repoRouter;