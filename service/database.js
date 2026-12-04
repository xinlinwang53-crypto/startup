const { MongoClient } = require('mongodb');
// Hosted deployments use a secret environment variable. Keep the existing
// configuration file as a fallback for local development and the AWS server.
let url = process.env.MONGODB_URI;
if (!url) {
    const config = require('./dbConfig.json');
    url = `mongodb+srv://${encodeURIComponent(config.userName)}:${encodeURIComponent(config.password)}@${config.hostname}`;
}
const client = new MongoClient(url);
const db = client.db('startup');

const userCollection = db.collection('user');
const statusCollection = db.collection('status');


(async function testConnection() {
    try {
        await db.command({ ping: 1 });
        console.log(`Connect to database`);
    } catch (ex) {
        console.error('Unable to connect to MongoDB. Check credentials and network access.');
        process.exit(1);
    }
})();


function getUser(email) {
    return userCollection.findOne({ email: email });
}

function getUserByToken(token) {
    return userCollection.findOne({ token: token });
}

async function addUser(user) {
    await userCollection.insertOne(user);
}

async function updateUser(user) {
    await userCollection.updateOne({ email: user.email }, { $set: user });
}

async function updateUserRemoveAuth(user) {
    await userCollection.updateOne({ email: user.email }, { $unset: { token: 1 } });
}


async function addorupdatestatus(status) {
    await statusCollection.updateOne(
        { name: status.name },
        { $set: status },
        { upsert: true }
    )
}


async function getStatuses(user) {
    const friends = user.friends || [];

    const statuslist = await statusCollection.find({
        $or: [
            { name: user.email },
            { name: { $in: friends } }
        ]
    }).toArray();

    for (const statu of statuslist) {
    const OneUser = await getUser(statu.name);
    statu.avatar = OneUser.avatar;}

    statuslist.sort((a, b) => {
        if (a.name === user.email) return -1;
        if (b.name === user.email) return 1;
        return 0
    });


    return statuslist;

};

function getmystatus(user) {
    return statusCollection.findOne(
        { name: user.email }
    )
}




module.exports = {
    getUser,
    getUserByToken,
    addUser,
    updateUser,
    updateUserRemoveAuth,
    addorupdatestatus,
    getStatuses,
    getmystatus
};
