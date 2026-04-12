import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import admin from 'firebase-admin';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId: firebaseConfig.projectId,
  });
}

const db = admin.firestore();
if (firebaseConfig.firestoreDatabaseId) {
  // Note: In some environments, you might need to specify the databaseId differently
  // but for standard Cloud Run / Firebase setups, the default app uses the default DB
  // unless specified.
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Disable caching for all API routes
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    res.set('Surrogate-Control', 'no-store');
    next();
  });

  // Middleware to verify Firebase ID Token
  const authenticate = async (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const idToken = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await admin.auth().verifyIdToken(idToken);
      req.user = decodedToken;
      next();
    } catch (error) {
      console.error('Error verifying token:', error);
      res.status(401).json({ error: 'Unauthorized' });
    }
  };

  // API Routes
  
  // Messages
  app.get('/api/messages', authenticate, async (req, res) => {
    try {
      const snapshot = await db.collection('messages').orderBy('created_at', 'desc').get();
      const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch messages' });
    }
  });

  app.post('/api/messages', async (req, res) => {
    try {
      const message = {
        ...req.body,
        created_at: new Date().toISOString(),
        is_read: false
      };
      const docRef = await db.collection('messages').add(message);
      res.json({ id: docRef.id, ...message });
    } catch (error) {
      res.status(500).json({ error: 'Failed to send message' });
    }
  });

  app.put('/api/messages/:id', authenticate, async (req, res) => {
    try {
      await db.collection('messages').doc(req.params.id).update(req.body);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update message' });
    }
  });

  app.delete('/api/messages/:id', authenticate, async (req, res) => {
    try {
      await db.collection('messages').doc(req.params.id).delete();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete message' });
    }
  });

  // Settings
  app.get('/api/settings', async (req, res) => {
    try {
      const snapshot = await db.collection('settings').get();
      const settings: any = {};
      snapshot.forEach(doc => {
        settings[doc.id] = doc.data().value;
      });
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  });

  app.get('/api/public/settings', async (req, res) => {
    try {
      const snapshot = await db.collection('settings').get();
      const settings: any = {};
      snapshot.forEach(doc => {
        settings[doc.id] = doc.data().value;
      });
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  });

  // Generic CRUD Routes
  const genericCollections = [
    'students', 'batches', 'programs', 'courses', 'notices', 'resources', 
    'routines', 'gallery', 'exams', 'chapters', 'class-slides', 'payments', 
    'results', 'reviews', 'video-classes', 'degrees', 'study-materials',
    'web-recorded-classes', 'web-class-schedules', 'enrollments',
    'live-classes', 'attendance', 'moderators', 'live-chat-messages', 
    'live-polls', 'live-reactions', 'live-participants'
  ];

  genericCollections.forEach(collectionName => {
    // GET all
    app.get(`/api/${collectionName}`, async (req, res) => {
      try {
        let query: any = db.collection(collectionName);
        
        // Handle query parameters for filtering
        Object.keys(req.query).forEach(key => {
          query = query.where(key, '==', req.query[key]);
        });

        const snapshot = await query.get();
        const data = snapshot.docs.map((doc: any) => ({ id: doc.id, ...doc.data() }));
        res.json(data);
      } catch (error) {
        console.error(`Error fetching ${collectionName}:`, error);
        res.status(500).json({ error: `Failed to fetch ${collectionName}` });
      }
    });

    // GET one
    app.get(`/api/${collectionName}/:id`, async (req, res) => {
      try {
        const doc = await db.collection(collectionName).doc(req.params.id).get();
        if (!doc.exists) return res.status(404).json({ error: 'Not found' });
        res.json({ id: doc.id, ...doc.data() });
      } catch (error) {
        res.status(500).json({ error: 'Failed to fetch document' });
      }
    });

    // POST
    app.post(`/api/${collectionName}`, authenticate, async (req, res) => {
      try {
        const data = { ...req.body, created_at: new Date().toISOString() };
        const docRef = await db.collection(collectionName).add(data);
        res.json({ id: docRef.id, ...data });
      } catch (error) {
        res.status(500).json({ error: 'Failed to create document' });
      }
    });

    // PUT
    app.put(`/api/${collectionName}/:id`, authenticate, async (req, res) => {
      try {
        await db.collection(collectionName).doc(req.params.id).update(req.body);
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: 'Failed to update document' });
      }
    });

    // DELETE
    app.delete(`/api/${collectionName}/:id`, authenticate, async (req, res) => {
      try {
        await db.collection(collectionName).doc(req.params.id).delete();
        res.json({ success: true });
      } catch (error) {
        res.status(500).json({ error: 'Failed to delete document' });
      }
    });
  });

  // Specific Student Status Update
  app.patch('/api/students/:id/status', authenticate, async (req, res) => {
    try {
      const { status } = req.body;
      await db.collection('students').doc(req.params.id).update({ status });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update student status' });
    }
  });

  // Reset Data Route
  app.post('/api/reset-data', authenticate, async (req: any, res) => {
    try {
      const { type } = req.body;
      const validTypes = [...genericCollections, 'messages'];
      if (!validTypes.includes(type)) {
        return res.status(400).json({ error: 'Invalid data type' });
      }

      const snapshot = await db.collection(type).get();
      const batch = db.batch();
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();

      res.json({ success: true });
    } catch (error) {
      console.error('Error resetting data:', error);
      res.status(500).json({ error: 'Failed to reset data' });
    }
  });

  // Mark Attendance Route
  app.post('/api/attendance/mark-present', authenticate, async (req: any, res) => {
    try {
      const { batch_id, date, type } = req.body;
      const attendanceData = {
        student_id: req.user.uid,
        email: req.user.email,
        batch_id,
        date,
        type,
        status: 'present',
        created_at: new Date().toISOString()
      };
      await db.collection('attendance').add(attendanceData);
      res.json({ success: true });
    } catch (error) {
      console.error('Error marking attendance:', error);
      res.status(500).json({ error: 'Failed to mark attendance' });
    }
  });

  // Auto Absent Route
  app.post('/api/attendance/auto-absent', authenticate, async (req, res) => {
    try {
      const { batch_id, date } = req.body;
      
      // Get all students in this batch
      const studentsSnapshot = await db.collection('students').where('batch_id', '==', batch_id).get();
      const students = studentsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Get existing attendance for this date and batch
      const attendanceSnapshot = await db.collection('attendance')
        .where('batch_id', '==', batch_id)
        .where('date', '==', date)
        .get();
      const markedStudentIds = new Set(attendanceSnapshot.docs.map(doc => doc.data().student_id));
      
      let count = 0;
      const batch = db.batch();
      
      students.forEach((student: any) => {
        if (!markedStudentIds.has(student.id)) {
          const ref = db.collection('attendance').doc();
          batch.set(ref, {
            student_id: student.id,
            email: student.email,
            batch_id,
            date,
            type: 'class',
            status: 'absent',
            created_at: new Date().toISOString()
          });
          count++;
        }
      });
      
      await batch.commit();
      res.json({ success: true, count });
    } catch (error) {
      console.error('Error auto-marking absent:', error);
      res.status(500).json({ error: 'Failed to auto-mark absent' });
    }
  });

  // Auth Profile Update
  app.put('/api/auth/profile', authenticate, async (req: any, res) => {
    try {
      const { name, email } = req.body;
      await admin.auth().updateUser(req.user.uid, {
        displayName: name,
        email: email
      });
      res.json({ success: true });
    } catch (error) {
      console.error('Error updating profile:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    }
  });

  // Auth Password Update
  app.put('/api/auth/password', authenticate, async (req: any, res) => {
    try {
      const { newPassword } = req.body;
      await admin.auth().updateUser(req.user.uid, {
        password: newPassword
      });
      res.json({ success: true });
    } catch (error) {
      console.error('Error updating password:', error);
      res.status(500).json({ error: 'Failed to update password' });
    }
  });

  // Special Routes
  app.get('/api/my-profile', authenticate, async (req: any, res) => {
    try {
      const snapshot = await db.collection('students').where('email', '==', req.user.email).limit(1).get();
      if (snapshot.empty) return res.status(404).json({ error: 'Profile not found' });
      const student = snapshot.docs[0];
      const studentData = student.data();
      
      // Fetch results for this student
      const resultsSnapshot = await db.collection('results').where('student_id', '==', student.id).get();
      const results = resultsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Fetch attendance for this student - check both student.id and req.user.uid for compatibility
      const attendanceSnapshot = await db.collection('attendance')
        .where('email', '==', req.user.email)
        .get();
      const attendance = attendanceSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      res.json({ 
        user: { id: student.id, ...studentData }, 
        results,
        attendance
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
      res.status(500).json({ error: 'Failed to fetch profile' });
    }
  });

  app.get('/api/my-enrollments', authenticate, async (req: any, res) => {
    try {
      const snapshot = await db.collection('enrollments').where('email', '==', req.user.email).get();
      const enrollments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(enrollments);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch enrollments' });
    }
  });

  // Public routes (no auth needed for some GETs)
  app.get('/api/public/notices', async (req, res) => {
    try {
      const snapshot = await db.collection('notices').where('is_verified', '==', true).get();
      const notices = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(notices);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch notices' });
    }
  });

  app.get('/api/public/results', async (req, res) => {
    try {
      const snapshot = await db.collection('results').get();
      const results = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch results' });
    }
  });

  app.get('/api/public/exams', async (req, res) => {
    try {
      const snapshot = await db.collection('exams').get();
      const exams = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(exams);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch exams' });
    }
  });

  app.get('/api/public/programs', async (req, res) => {
    try {
      const snapshot = await db.collection('programs').get();
      const programs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(programs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch programs' });
    }
  });

  app.get('/api/public/batches', async (req, res) => {
    try {
      const snapshot = await db.collection('batches').get();
      const batches = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      res.json(batches);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch batches' });
    }
  });

  app.get('/api/public/settings', async (req, res) => {
    try {
      const snapshot = await db.collection('settings').get();
      const settings: any = {};
      snapshot.forEach(doc => {
        settings[doc.id] = doc.data().value;
      });
      res.json(settings);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch settings' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
