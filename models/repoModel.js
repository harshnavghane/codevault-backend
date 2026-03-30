const mongoose = require("mongoose");
const { Schema } = mongoose;

const RepositorySchema = new Schema({
    name: {
        type: String,
        required: true,
        unique: true,
    },
    description: {
        type: String,
    },
    content: [{
        type: String,
    }],
    visibility: {
        type: Boolean,
        default: true, // optional but recommended
    },
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    issues: [{
        type: Schema.Types.ObjectId,
        ref: "Issue",
    }],
    views: {
        type: Number,
        default: 0
    },
    // file: {
    //     type: String,
    // }
    files: [{
        filename: String,
        uploadedAt: {
            type: Date,
            default: Date.now
        }
    }]
}, {
    timestamps: true,
});

const Repository = mongoose.model("Repository", RepositorySchema);
module.exports = Repository;