# Todo App - Vue.js Frontend

A modern, responsive todo application built with Vue.js 3, TypeScript, and TailwindCSS. This frontend provides the same functionality as the React version but uses Vue.js ecosystem.

## 🚀 Features

### Core Functionality
- **User Authentication** - Login and registration with JWT tokens
- **Task Management** - Create, read, update, delete tasks
- **Project Management** - Organize tasks into projects
- **Drag & Drop** - Reorder tasks with @dnd-kit
- **Real-time Updates** - Live data synchronization
- **Responsive Design** - Mobile-first approach

### User Experience
- **Dark/Light Theme** - System preference detection
- **Modern UI** - Clean, professional interface
- **Loading States** - Skeleton loaders and indicators
- **Error Handling** - User-friendly error messages
- **Toast Notifications** - Success and error feedback
- **Accessibility** - WCAG compliant design

### Technical Features
- **TypeScript** - Full type safety
- **Pinia Store** - State management
- **Vue Router** - Client-side routing
- **Axios** - HTTP client with interceptors
- **TailwindCSS** - Utility-first CSS framework
- **Vite** - Fast build tool and dev server

## 🛠️ Tech Stack

- **Framework**: Vue.js 3 with Composition API
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **State Management**: Pinia
- **Routing**: Vue Router 4
- **HTTP Client**: Axios
- **Drag & Drop**: @dnd-kit
- **Build Tool**: Vite
- **Package Manager**: npm

## 📁 Project Structure

```
src/
├── components/          # Reusable Vue components
│   ├── AppLayout.vue   # Main layout component
│   ├── TaskCard.vue    # Task card component
│   ├── TaskModal.vue   # Task create/edit modal
│   ├── ProjectCard.vue # Project card component
│   └── ProjectModal.vue# Project create/edit modal
├── views/              # Page components
│   ├── LoginView.vue   # Login page
│   ├── RegisterView.vue# Registration page
│   ├── DashboardView.vue# Dashboard page
│   ├── TasksView.vue   # Tasks management page
│   ├── ProjectsView.vue# Projects management page
│   └── SettingsView.vue# User settings page
├── stores/             # Pinia stores
│   ├── auth.ts        # Authentication store
│   ├── theme.ts       # Theme management store
│   ├── tasks.ts       # Tasks management store
│   └── projects.ts    # Projects management store
├── types/              # TypeScript type definitions
│   └── index.ts       # Shared types
├── utils/              # Utility functions
│   └── api.ts         # API client configuration
├── router/             # Vue Router configuration
│   └── index.ts       # Route definitions
├── assets/             # Static assets
│   └── main.css       # Global styles
└── main.ts            # Application entry point
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- npm 9+
- Backend API running on port 3001

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file:
   ```env
   VITE_API_URL=http://localhost:3001
   VITE_APP_NAME=Todo App Vue
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   Navigate to `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## 🐳 Docker Deployment

### Using Docker Compose

1. **Start all services**
   ```bash
   docker-compose -f docker-compose.vue.yml up --build
   ```

2. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001

### Using Docker directly

1. **Build the image**
   ```bash
   docker build -f Dockerfile.vue -t todo-app-vue .
   ```

2. **Run the container**
   ```bash
   docker run -p 3000:3000 todo-app-vue
   ```

## 📱 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run type-check` - Run TypeScript type checking

## 🎨 Styling

The application uses TailwindCSS with a custom design system:

- **Colors**: Primary, success, warning, error, info palettes
- **Components**: Pre-built component classes
- **Dark Mode**: Automatic theme switching
- **Responsive**: Mobile-first design approach

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API URL | `http://localhost:3001` |
| `VITE_APP_NAME` | Application name | `Todo App Vue` |

### TailwindCSS Configuration

The app uses a custom TailwindCSS configuration with:
- Extended color palette
- Custom animations
- Component utilities
- Dark mode support

## 🧪 Testing

The application includes:
- TypeScript type checking
- ESLint code quality checks
- Component testing setup
- E2E testing capabilities

## 📦 Dependencies

### Production Dependencies
- `vue` - Vue.js framework
- `vue-router` - Client-side routing
- `pinia` - State management
- `axios` - HTTP client
- `@dnd-kit/core` - Drag and drop core
- `@dnd-kit/sortable` - Sortable functionality
- `@dnd-kit/utilities` - Drag and drop utilities
- `@vueuse/core` - Vue composition utilities

### Development Dependencies
- `@vitejs/plugin-vue` - Vite Vue plugin
- `typescript` - TypeScript support
- `tailwindcss` - CSS framework
- `vite` - Build tool
- `eslint` - Code linting
- `prettier` - Code formatting

## 🔒 Security

- JWT token authentication
- Automatic token refresh
- XSS protection
- CSRF protection
- Secure HTTP headers
- Input validation

## 🚀 Performance

- Code splitting
- Lazy loading
- Bundle optimization
- Image optimization
- Caching strategies
- Memory management

## 📱 Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆚 Comparison with React Version

| Feature | Vue.js | React |
|---------|--------|-------|
| Framework | Vue 3 | React 18 |
| State Management | Pinia | React Query + Context |
| Styling | TailwindCSS | Styled Components |
| Build Tool | Vite | Vite |
| Type Safety | TypeScript | TypeScript |
| Bundle Size | ~140KB | ~150KB |
| Performance | Excellent | Excellent |
| Developer Experience | Great | Great |

Both versions provide identical functionality with different technology stacks, allowing teams to choose their preferred framework.
