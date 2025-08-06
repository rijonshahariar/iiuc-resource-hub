const express = require('express');
const cors = require('cors');
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, doc, setDoc, getDocs, getDoc, updateDoc, deleteDoc, query, where, orderBy, addDoc } = require('firebase/firestore');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
require('dotenv').config();

const port = process.env.PORT || 5000;

const app = express();

app.use(cors());
app.use(express.json());

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDabCfKwcT-BhOQVspU53gNhbfPfHmOr9U",
  authDomain: "iiuc-resource.firebaseapp.com",
  projectId: "iiuc-resource",
  storageBucket: "iiuc-resource.firebasestorage.app",
  messagingSenderId: "338022025262",
  appId: "1:338022025262:web:21b4d09725bcca6db077bf",
  measurementId: "G-9HM7G52B9W"
};

// Initialize Firebase
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);
const auth = getAuth(firebaseApp);

async function run() {
  try {
    const userCollection = collection(db, 'users');
    const toolsCollection = collection(db, 'resources');
    const requestCollection = collection(db, 'requests');

    // Create user in Firebase Auth and Firestore
    app.post("/users", async (req, res) => {
      const { email, password, name, role } = req.body;
      if (!email || !password || !name || !role) {
        return res.status(400).send({ error: 'Missing required fields' });
      }
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const userData = {
          email,
          name,
          role,
          username: email.split('@')[0],
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(userCollection, userCredential.user.uid), userData);
        res.send({ id: userCredential.user.uid, ...userData });
      } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Get all users
    app.get("/users", async (req, res) => {
      const querySnapshot = await getDocs(userCollection);
      const result = [];
      querySnapshot.forEach((doc) => {
        result.push({ id: doc.id, ...doc.data() });
      });
      res.send(result);
    });

    // Update user role by ID
    app.put("/usersById", async (req, res) => {
      const id = req.query.id;
      const { role } = req.body;
      if (!id || !role) {
        return res.status(400).send({ error: 'Missing id or role' });
      }
      try {
        await updateDoc(doc(userCollection, id), { role });
        res.send({ modifiedCount: 1 });
      } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Get user by email
    app.get("/usersByEmail", async (req, res) => {
      const email = req.query.email;
      if (!email) {
        return res.status(400).send({ error: 'Missing email' });
      }
      const q = query(userCollection, where("email", "==", email));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const doc = querySnapshot.docs[0];
        res.send({ id: doc.id, ...doc.data() });
      } else {
        res.status(404).send({ error: 'User not found' });
      }
    });

    // Create resource
    app.post("/resources", async (req, res) => {
      const { name, type, description, quantity, condition, location, specifications } = req.body;
      if (!name || !type || !description || !quantity || !condition || !location) {
        return res.status(400).send({ error: 'Missing required fields' });
      }
      try {
        const resourceData = {
          name,
          type,
          description,
          quantity: parseInt(quantity),
          available: parseInt(quantity),
          condition,
          location,
          specifications: specifications || '',
          createdAt: new Date().toISOString()
        };
        const docRef = await addDoc(toolsCollection, resourceData);
        res.send({ insertedId: docRef.id });
      } catch (error) {
        console.error('Error adding resource:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Get all resources
    app.get("/resources", async (req, res) => {
      const q = query(toolsCollection, orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const result = [];
      querySnapshot.forEach((doc) => {
        result.push({ id: doc.id, ...doc.data() });
      });
      res.send(result);
    });

    // Get resource by ID
    app.get("/resources/:id", async (req, res) => {
      const id = req.params.id;
      const resourceDoc = await getDoc(doc(toolsCollection, id));
      if (resourceDoc.exists()) {
        res.send({ id: resourceDoc.id, ...resourceDoc.data() });
      } else {
        res.status(404).send({ error: 'Resource not found' });
      }
    });

   // server.js
app.put("/resources/:id", async (req, res) => {
    const id = req.params.id;
    const { name, type, description, quantity, condition, location, specifications } = req.body;
    if (!name || !type || !description || !quantity || !condition || !location) {
      return res.status(400).send({ error: 'Missing required fields' });
    }
    try {
      const resourceDoc = await getDoc(doc(toolsCollection, id));
      if (!resourceDoc.exists()) {
        return res.status(404).send({ error: 'Resource not found' });
      }
      const currentData = resourceDoc.data();
      const available = parseInt(quantity) - (currentData.quantity - currentData.available);
      if (available < 0) {
        return res.status(400).send({ error: 'Cannot reduce quantity below checked-out amount' });
      }
      const resourceData = {
        name,
        type,
        description,
        quantity: parseInt(quantity),
        available,
        condition,
        location,
        specifications: specifications || '',
        updatedAt: new Date().toISOString()
      };
      await updateDoc(doc(toolsCollection, id), resourceData);
      res.send({ modifiedCount: 1 });
    } catch (error) {
      console.error('Error updating resource:', error);
      res.status(500).send({ error: error.message });
    }
  });

    // Delete resource
    app.delete("/resources/:id", async (req, res) => {
      const id = req.params.id;
      try {
        await deleteDoc(doc(toolsCollection, id));
        res.send({ deletedCount: 1 });
      } catch (error) {
        console.error('Error deleting resource:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Create request
    app.post("/requests", async (req, res) => {
      const { resourceId, userId, userName, userEmail, userRole, purpose, startDate, endDate, quantity } = req.body;
      if (!resourceId || !userId || !userName || !userEmail || !userRole || !purpose || !startDate || !endDate || !quantity) {
        return res.status(400).send({ error: 'Missing required fields' });
      }
      try {
        const resourceDoc = await getDoc(doc(toolsCollection, resourceId));
        if (!resourceDoc.exists()) {
          return res.status(404).send({ error: 'Resource not found' });
        }
        const resourceData = resourceDoc.data();
        if (resourceData.available < quantity) {
          return res.status(400).send({ error: 'Insufficient resource quantity' });
        }
        const requestData = {
          resourceId,
          resourceName: resourceData.name,
          userId,
          userName,
          userEmail,
          userRole,
          purpose,
          startDate: new Date(startDate).toISOString(),
          endDate: new Date(endDate).toISOString(),
          quantity: parseInt(quantity),
          status: userRole === 'faculty' ? 'approved' : 'pending',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        if (userRole === 'faculty') {
          requestData.approvedBy = 'system';
          requestData.approvedAt = new Date().toISOString();
          await updateDoc(doc(toolsCollection, resourceId), { available: resourceData.available - quantity });
        }
        const docRef = await addDoc(requestCollection, requestData);
        res.send({ insertedId: docRef.id });
      } catch (error) {
        console.error('Error creating request:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Get all requests
    app.get("/requests", async (req, res) => {
      const q = query(requestCollection, orderBy("createdAt", "desc"));
      const querySnapshot = await getDocs(q);
      const result = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const endDate = new Date(data.endDate);
        const status = data.status;
        //endDate < new Date() && data.status === 'checked-out' ? 'overdue' : 
        result.push({ id: doc.id, ...data, status });
      });
      res.send(result);
    });

    // Get requests by email
    app.get("/requestsByEmail", async (req, res) => {
      const email = req.query.email;
      if (!email) {
        return res.status(400).send({ error: 'Missing email' });
      }
      const q = query(requestCollection, where("userEmail", "==", email));
      const querySnapshot = await getDocs(q);
      const result = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const endDate = new Date(data.endDate);
        const status =  data.status;
        //endDate < new Date() && data.status === 'checked-out' ? 'overdue' :
        result.push({ id: doc.id, ...data, status });
      });
      res.send(result);
    });

    // Approve request
    app.put("/requests/:id/approve", async (req, res) => {
      const id = req.params.id;
      const { approvedBy } = req.body;
      if (!approvedBy) {
        return res.status(400).send({ error: 'Missing approvedBy' });
      }
      try {
        const requestDoc = await getDoc(doc(requestCollection, id));
        if (!requestDoc.exists()) {
          return res.status(404).send({ error: 'Request not found' });
        }
        const requestData = requestDoc.data();
        const resourceDoc = await getDoc(doc(toolsCollection, requestData.resourceId));
        if (!resourceDoc.exists()) {
          return res.status(404).send({ error: 'Resource not found' });
        }
        const resourceData = resourceDoc.data();
        if (resourceData.available < requestData.quantity) {
          return res.status(400).send({ error: 'Insufficient resource quantity' });
        }
        await updateDoc(doc(requestCollection, id), {
          status: 'approved',
          approvedBy,
          approvedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        await updateDoc(doc(toolsCollection, requestData.resourceId), {
          available: resourceData.available - requestData.quantity
        });
        res.send({ modifiedCount: 1 });
      } catch (error) {
        console.error('Error approving request:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Deny request
    app.put("/requests/:id/deny", async (req, res) => {
      const id = req.params.id;
      const { reason } = req.body;
      try {
        await updateDoc(doc(requestCollection, id), {
          status: 'denied',
          denyReason: reason || 'Request denied',
          updatedAt: new Date().toISOString()
        });
        res.send({ modifiedCount: 1 });
      } catch (error) {
        console.error('Error denying request:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Checkout request
    app.put("/requests/:id/checkout", async (req, res) => {
      const id = req.params.id;
      try {
        await updateDoc(doc(requestCollection, id), {
          status: 'checked-out',
          updatedAt: new Date().toISOString()
        });
        res.send({ modifiedCount: 1 });
      } catch (error) {
        console.error('Error checking out request:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Return request
    app.put("/requests/:id/return", async (req, res) => {
      const id = req.params.id;
      try {
        const requestDoc = await getDoc(doc(requestCollection, id));
        if (!requestDoc.exists()) {
          return res.status(404).send({ error: 'Request not found' });
        }
        const requestData = requestDoc.data();
        const resourceDoc = await getDoc(doc(toolsCollection, requestData.resourceId));
        if (!resourceDoc.exists()) {
          return res.status(404).send({ error: 'Resource not found' });
        }
        const resourceData = resourceDoc.data();
        await updateDoc(doc(requestCollection, id), {
          status: 'returned',
          returnedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        await updateDoc(doc(toolsCollection, requestData.resourceId), {
          available: resourceData.available + requestData.quantity
        });
        res.send({ modifiedCount: 1 });
      } catch (error) {
        console.error('Error returning request:', error);
        res.status(500).send({ error: error.message });
      }
    });

    // Get analytics
    app.get("/analytics", async (req, res) => {
      try {
        const requestsSnapshot = await getDocs(requestCollection);
        const resourcesSnapshot = await getDocs(toolsCollection);
        
        const requests = [];
        requestsSnapshot.forEach((doc) => {
          const data = doc.data();
          const endDate = new Date(data.endDate);
          const status = endDate < new Date() && data.status === 'checked-out' ? 'overdue' : data.status;
          requests.push({ id: doc.id, ...data, status });
        });

        const mostRequestedResources = {};
        requests.forEach((req) => {
          mostRequestedResources[req.resourceId] = mostRequestedResources[req.resourceId] || {
            resourceId: req.resourceId,
            resourceName: req.resourceName,
            requestCount: 0
          };
          mostRequestedResources[req.resourceId].requestCount += 1;
        });

        const requestsByMonth = {};
        requests.forEach((req) => {
          const month = new Date(req.createdAt).toLocaleString('en-US', { month: 'short' });
          requestsByMonth[month] = (requestsByMonth[month] || 0) + 1;
        });

        const userActivityByRole = {
          student: requests.filter(r => r.userRole === 'student').length,
          faculty: requests.filter(r => r.userRole === 'faculty').length,
          admin: requests.filter(r => r.userRole === 'admin').length
        };

        const analytics = {
          totalRequests: requests.length,
          approvedRequests: requests.filter(r => r.status === 'approved' || r.status === 'checked-out' || r.status === 'returned').length,
          deniedRequests: requests.filter(r => r.status === 'denied').length,
          overdueItems: requests.filter(r => r.status === 'overdue').length,
          mostRequestedResources: Object.values(mostRequestedResources).sort((a, b) => b.requestCount - a.requestCount).slice(0, 5),
          requestsByMonth: Object.entries(requestsByMonth).map(([month, count]) => ({ month, count })),
          userActivityByRole
        };

        res.send(analytics);
      } catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).send({ error: error.message });
      }
    });

  } catch (error) {
    console.error('Server error:', error);
  }
}

run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('Server is Running');
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});