const fs = require("fs").promises;
const path = require("path");
const { s3, S3_BUCKET } = require("../config/aws-config");

async function pushRepo() {
    const repoPath = path.resolve(process.cwd(), ".apnaGit");
    const commitsPath = path.join(repoPath, "commits");

    try {
        const commitDirs = await fs.readdir(commitsPath);
        for (const commitDir of commitDirs) {
            const commitPath = path.join(commitsPath, commitDir);
            const files = await fs.readdir(commitPath);

            for (const file of files) {
                const filePath = path.join(commitPath, file);
                const fileContent = await fs.readFile(filePath);
                const params = {
                    Bucket: S3_BUCKET,
                    Key: `commits/${commitDir}/${file}`,
                    Body: fileContent,
                };

                await s3.upload(params).promise();
            }
        }

        console.log("All commits pushed to S3.");
    } catch (err) {
        console.error("Error pushing to S3 : ", err);
    }
}

module.exports = { pushRepo };


// const fs = require("fs").promises;
// const path = require("path");
// const { s3, S3_BUCKET } = require("../config/aws-config");
// console.log("Using S3 bucket:", S3_BUCKET);

// async function pushRepo() {
//     const repoPath = path.resolve(process.cwd(), ".apnaGit");
//     const commitsPath = path.join(repoPath, "commits");

//     try {
//         // ✅ Check repo exists
//         await fs.access(commitsPath);

//         const commitDirs = await fs.readdir(commitsPath);

//         if (commitDirs.length === 0) {
//             console.log("No commits to push.");
//             return;
//         }

//         for (const commitDir of commitDirs) {
//             const commitPath = path.join(commitsPath, commitDir);

//             const stat = await fs.stat(commitPath);
//             if (!stat.isDirectory()) continue;

//             const files = await fs.readdir(commitPath);

//             for (const file of files) {
//                 const filePath = path.join(commitPath, file);
//                 const fileStat = await fs.stat(filePath);
//                 if (!fileStat.isFile()) continue;

//                 const fileContent = await fs.readFile(filePath);

//                 const params = {
//                     Bucket: S3_BUCKET,
//                     Key: `commits/${commitDir}/${file}`,
//                     Body: fileContent,
//                 };

//                 await s3.upload(params).promise();
//             }
//         }

//         console.log("All commits pushed to S3.");
//     } catch (err) {
//         if (err.code === "ENOENT") {
//             console.error("Repository not initialized. Run `apnaGit init` first.");
//         } else {
//             console.error("Error pushing to S3:", err);
//         }
//     }
// }

// module.exports = { pushRepo };