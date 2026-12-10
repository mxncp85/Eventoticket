import { app } from './app.js'
import { config } from './config.js'
import { connectDb } from './db.js'
import { startScheduler } from './scheduler.js'
import { User } from './modules/auth/user.model.js'


await connectDb(config.mongoUri)
await User.init() // garantit que l'index unique sur l'e-mail existe avant la première inscription
app.listen(config.port, '0.0.0.0', () => console.log(`API : http://localhost:${config.port}/api/v1`))
startScheduler()
