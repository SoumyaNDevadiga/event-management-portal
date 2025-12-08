import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Home, 
  Calendar, 
  Star, 
  MessageSquare, 
  User, 
  LogOut, 
  Settings, 
  Shield, 
  LayoutDashboard, 
  PlusSquare, 
  ListOrdered, 
  Users, 
  BarChart2, 
  ChevronDown, 
  Search, 
  Filter, 
  CalendarDays, 
  Clock, 
  MapPin, 
  Ticket, 
  Users2, 
  Upload, 
  Edit, 
  Trash2, 
  FileText, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  MoreVertical,
  Bell,
  Mail,
  ChevronLeft,
  ChevronRight,
  Eye,
  Send,
  BarChart,
  DollarSign,
  Info,
  Image as ImageIcon, // Import Image icon
  MessageCircle // Import MessageCircle for Feedback
} from 'lucide-react';

// --- API Configuration ---
const API_URL = 'http://localhost:3001/api'; // Your backend server URL

// --- Helper for API calls ---
const apiRequest = async (endpoint, method = 'GET', body = null) => {
  const token = localStorage.getItem('token'); // Use localStorage for token persistence
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    },
    body: body ? JSON.stringify(body) : null
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, options);
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'API request failed');
    }
    if (response.status === 204) return null; // Handle 204 No Content
    return response.json();
  } catch (error) {
    console.error(`API Error on ${method} ${endpoint}:`, error);
    throw error;
  }
};

// --- NEW Notification Component ---
const Notification = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3000); // Auto-dismiss after 3 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';
  const Icon = type === 'success' ? CheckCircle : XCircle;

  return (
    <div className={`fixed top-5 right-5 z-[100] p-4 rounded-lg shadow-md text-white ${bgColor}`}>
      <div className="flex items-center">
        <Icon className="w-5 h-5 mr-3" />
        <p>{message}</p>
        <button onClick={onClose} className="ml-4 p-1 rounded-full hover:bg-black/10">
          <XCircle className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};


// --- Main Application ---
export default function App() {
  // --- STATE MANAGEMENT ---
  const [page, setPage] = useState('login'); 
  const [user, setUser] = useState(null); // Stores { id, email, role, ... }
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [modal, setModal] = useState(null); 
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedQuery, setSelectedQuery] = useState(null);
  const [notification, setNotification] = useState(null); // { message, type }

  // Effect to check token on app load
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setPage(parsedUser.role === 'admin' ? 'admin/dashboard' : 'user/home');
    } else {
      setPage('login');
    }
  }, []);

  // --- REAL AUTH FUNCTIONS ---
  const handleLogin = async (email, password) => {
    try {
      const data = await apiRequest('/login', 'POST', { email, password });
      localStorage.setItem('token', data.accessToken);
      localStorage.setItem('user', JSON.stringify(data.user)); // This now contains 'full_name'
      setToken(data.accessToken);
      setUser(data.user);
      
      // Set notification AND set page
      setNotification({ type: 'success', message: 'Login successful! Loading dashboard...' });
      setPage(data.user.role === 'admin' ? 'admin/dashboard' : 'user/home');

    } catch (error) {
      console.error('Login failed:', error);
      setNotification({ type: 'error', message: error.message || 'Login failed. Please check credentials.' });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setPage('login');
    setNotification({ type: 'success', message: 'You have been logged out.' });
  };

  const handleRegister = async (fullName, email, password) => {
    try {
      await apiRequest('/register', 'POST', { fullName, email, password });
      setPage('login'); // Go to login page after successful registration
      setNotification({ type: 'success', message: 'Registration successful! Please log in.' });
    } catch (error) {
      console.error('Registration failed:', error);
      setNotification({ type: 'error', message: error.message || 'Registration failed.' });
    }
  };

  // --- MODAL HANDLERS ---
  const openModal = (modalType, data = null) => {
    setModal(modalType);
    if (data) {
      if (modalType.includes('Event')) setSelectedEvent(data);
      if (modalType.includes('Query')) setSelectedQuery(data);
    }
  };

  const closeModal = () => {
    setModal(null);
    setSelectedEvent(null);
    setSelectedQuery(null);
  };

  // --- *** FIXED PAGE ROUTING *** ---
  const renderPage = () => {
    // User Pages
    if (page.startsWith('user/')) {
      if (!user || user.role !== 'user') return <LoginPage onLogin={handleLogin} setPage={setPage} />; // Security check
      return (
        <UserWrapper user={user} page={page} setPage={setPage} handleLogout={handleLogout} openModal={openModal}>
          {/* All components are rendered, but only the active one is 'block' */}
          <div className={page === 'user/home' ? 'block' : 'hidden'}>
            <UserHome openModal={openModal} />
          </div>
          <div className={page === 'user/myevents' ? 'block' : 'hidden'}>
            <UserMyEvents />
          </div>
          <div className={page === 'user/feedback' ? 'block' : 'hidden'}>
            <UserFeedback />
          </div>
          <div className={page === 'user/support' ? 'block' : 'hidden'}>
            <UserSupport openModal={openModal} />
          </div>
          <div className={page === 'user/settings' ? 'block' : 'hidden'}>
            <UserSettings user={user} onProfileUpdate={setUser} />
          </div>
        </UserWrapper>
      );
    }

    // Admin Pages
    if (page.startsWith('admin/')) {
      if (!user || user.role !== 'admin') return <LoginPage onLogin={handleLogin} setPage={setPage} />; // Security check
      return (
        <AdminWrapper user={user} page={page} setPage={setPage} handleLogout={handleLogout}>
          {/* All components are rendered, but only the active one is 'block' */}
          <div className={page === 'admin/dashboard' ? 'block' : 'hidden'}>
            <AdminDashboard setPage={setPage} />
          </div>
          <div className={page === 'admin/create' ? 'block' : 'hidden'}>
            <AdminCreateEvent setPage={setPage} setNotification={setNotification} />
          </div>
          <div className={page === 'admin/manage' ? 'block' : 'hidden'}>
            <AdminManageEvents openModal={openModal} />
          </div>
          <div className={page === 'admin/participants' ? 'block' : 'hidden'}>
            <AdminParticipants />
          </div>
          <div className={page === 'admin/support' ? 'block' : 'hidden'}>
            <AdminSupport openModal={openModal} />
          </div>
          <div className={page === 'admin/analytics' ? 'block' : 'hidden'}>
            <AdminAnalytics />
          </div>
          {/* --- NEW FEEDBACK PAGE --- */}
          <div className={page === 'admin/feedback' ? 'block' : 'hidden'}>
            <AdminFeedback />
          </div>
           {/* --- END NEW FEEDBACK PAGE --- */}
          <div className={page === 'admin/settings' ? 'block' : 'hidden'}>
            <AdminSettings user={user} onProfileUpdate={setUser} />
          </div>
        </AdminWrapper>
      );
    }

    // Auth Pages
    switch (page) {
      case 'login':
        return <LoginPage onLogin={handleLogin} setPage={setPage} />;
      case 'register':
        return <RegisterPage onRegister={handleRegister} setPage={setPage} />;
      default:
        // If page is something unexpected, default to login
        return <LoginPage onLogin={handleLogin} setPage={setPage} />;
    }
  };

  // --- MODAL ROUTING ---
  const renderModal = () => {
    if (!modal) return null;

    return (
      <Modal onClose={closeModal}>
        {modal === 'newQuery' && <NewQueryForm onClose={closeModal} />}
        {modal === 'viewQuery' && <ViewQueryModal queryId={selectedQuery.id} userRole={user.role} onClose={closeModal} />}
        {modal === 'viewEvent' && <EventDetailsModal event={selectedEvent} onClose={closeModal} setNotification={setNotification} />}
        {modal === 'editEvent' && <AdminCreateEvent eventToEdit={selectedEvent} setPage={setPage} onClose={closeModal} setNotification={setNotification} />}
      </Modal>
    );
  };

  return (
    <div className="font-inter bg-gray-100 min-h-screen">
      {notification && (
        <Notification
          message={notification.message}
          type={notification.type}
          onClose={() => setNotification(null)}
        />
      )}
      {renderPage()}
      {renderModal()}
    </div>
  );
}

// --- AUTH PAGES ---

const LoginPage = ({ onLogin, setPage }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(email, password);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md">
        <h2 className="text-3xl font-bold text-center text-indigo-600">
          Event Portal
        </h2>
        <h3 className="text-xl font-semibold text-center text-gray-700">
          Welcome Back!
        </h3>
        <form className="space-y-6" onSubmit={handleSubmit}>
          <Input id="email" type="email" label="Email Address" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          <Input id="password" type="password" label="Password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input id="remember" name="remember" type="checkbox" className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500" />
              <label htmlFor="remember" className="block ml-2 text-sm text-gray-900">Remember me</label>
            </div>
            <a href="#" className="text-sm font-medium text-indigo-600 hover:text-indigo-500">
              Forgot password?
            </a>
          </div>
          <Button type="submit" fullWidth>
            Sign In
          </Button>
        </form>
        <p className="text-sm text-center text-gray-600">
          Don't have an account?{' '}
          <a href="#" onClick={() => setPage('register')} className="font-medium text-indigo-600 hover:text-indigo-500">
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
};

const RegisterPage = ({ onRegister, setPage }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert("Passwords don't match!"); // Replace with a proper UI message
      return;
    }
    onRegister(fullName, email, password);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md">
        <h2 className="text-3xl font-bold text-center text-indigo-600">
          Create Account
        </h2>
        <form className="space-y-6" onSubmit={handleSubmit}>
          <Input id="username" type="text" label="Full Name" placeholder="John Doe" value={fullName} onChange={e => setFullName(e.target.value)} required />
          <Input id="email" type="email" label="Email Address" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          <Input id="password" type="password" label="Password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          <Input id="confirm-password" type="password" label="Confirm Password" placeholder="••••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
          <Button type="submit" fullWidth>
            Sign Up
          </Button>
        </form>
        <p className="text-sm text-center text-gray-600">
          Already have an account?{' '}
          <a href="#" onClick={() => setPage('login')} className="font-medium text-indigo-600 hover:text-indigo-500">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
};

// --- USER DASHBOARD ---

const UserWrapper = ({ children, page, setPage, handleLogout, openModal, user }) => {
  return (
    <div className="flex h-screen">
      {/* User Sidebar */}
      <nav className="w-64 bg-white shadow-lg flex flex-col">
        <div className="flex items-center justify-center h-20 border-b">
          <h1 className="text-2xl font-bold text-indigo-600">User Portal</h1>
        </div>
        <div className="flex-1 p-4 space-y-2">
          <UserSidebarLink icon={<Home />} label="Home" active={page === 'user/home'} onClick={() => setPage('user/home')} />
          <UserSidebarLink icon={<Calendar />} label="My Events" active={page === 'user/myevents'} onClick={() => setPage('user/myevents')} />
          <UserSidebarLink icon={<Star />} label="Feedback" active={page === 'user/feedback'} onClick={() => setPage('user/feedback')} />
          <UserSidebarLink icon={<MessageSquare />} label="Support" active={page === 'user/support'} onClick={() => setPage('user/support')} />
          <UserSidebarLink icon={<Settings />} label="Settings" active={page === 'user/settings'} onClick={() => setPage('user/settings')} />
        </div>
        <div className="p-4 border-t">
          <UserSidebarLink icon={<LogOut />} label="Logout" onClick={handleLogout} />
        </div>
      </nav>
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* User Header */}
        <header className="flex items-center justify-between h-20 px-8 bg-white border-b">
           <div className="relative w-full max-w-lg">
            <input
              type="text"
              placeholder="Search for events..."
              className="w-full py-2 pl-10 pr-4 text-gray-700 bg-gray-100 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <Search className="absolute w-5 h-5 text-gray-400 left-3 top-1/2 -translate-y-1/2" />
          </div>
          <div className="flex items-center space-x-6">
            <Bell className="w-6 h-6 text-gray-500 cursor-pointer hover:text-indigo-600" />
            <UserMenu user={user} onLogout={handleLogout} />
          </div>
        </header>
        
        {/* Page Content */}
        <main className="flex-1 p-8 overflow-y-auto bg-gray-100">
          {children}
        </main>
      </div>
    </div>
  );
};

const UserSidebarLink = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center w-full px-4 py-3 space-x-3 text-sm font-medium rounded-lg ${
      active
        ? 'bg-indigo-100 text-indigo-700'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`}
  >
    {React.cloneElement(icon, { className: 'w-5 h-5' })}
    <span>{label}</span>
  </button>
);

const UserMenu = ({ user, onLogout }) => {
  return (
    <div className="relative">
      <button className="flex items-center space-x-2">
        <img
          className="w-10 h-10 rounded-full"
          src={`https://placehold.co/100x100/6366f1/white?text=${user.email ? user.email[0].toUpperCase() : 'U'}`}
          alt="User avatar"
        />
        <div className="text-left">
          <div className="text-sm font-semibold text-gray-800">{user.full_name || 'Demo User'}</div>
          <div className="text-xs text-gray-500">{user.email || 'user@example.com'}</div>
        </div>
        <ChevronDown className="w-4 h-4 text-gray-400" />
      </button>
      {/* Dropdown would be implemented here, e.g., with onLogout */}
    </div>
  );
};


const UserHome = ({ openModal }) => {
  const categories = ['All', 'Technical', 'Cultural', 'Sports', 'Workshop', 'Seminar'];
  const [activeCategory, setActiveCategory] = useState('All');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- REFRESH LOGIC REMOVED ---
  const fetchEvents = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/events');
      setEvents(data);
    } catch (error) {
      console.error("Failed to fetch events:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  const filteredEvents = useMemo(() => {
    return events.filter(event => activeCategory === 'All' || event.category === activeCategory);
  }, [events, activeCategory]);

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Explore Events</h2>
      
      {/* Category Filters */}
      <div className="flex flex-wrap gap-2">
        {categories.map(category => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`px-4 py-2 text-sm font-medium rounded-full ${
              activeCategory === category
                ? 'bg-indigo-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Event Cards Grid */}
      {loading ? ( 
        <p>Loading events...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map(event => (
            <EventCard key={event.id} event={event} openModal={openModal} />
          ))}
        </div>
      )}
    </div>
  );
};

const EventCard = ({ event, openModal }) => (
  <div className="bg-white rounded-lg shadow-md overflow-hidden transition-all hover:shadow-lg">
    <img src={event.poster_url || 'https://placehold.co/600x400/6366f1/white?text=Event'} alt={event.title} className="w-full h-48 object-cover" />
    <div className="p-4">
      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
        event.category === 'Technical' ? 'bg-blue-100 text-blue-800' :
        event.category === 'Cultural' ? 'bg-pink-100 text-pink-800' :
        event.category === 'Sports' ? 'bg-green-100 text-green-800' :
        'bg-purple-100 text-purple-800'
      }`}>
        {event.category}
      </span>
      <h3 className="mt-2 text-xl font-bold text-gray-800">{event.title}</h3>
      <div className="mt-2 space-y-1 text-sm text-gray-600">
        <div className="flex items-center space-x-2">
          <CalendarDays className="w-4 h-4 text-indigo-500" />
          <span>{new Date(event.event_date).toLocaleDateString()} at {event.event_time}</span>
        </div>
        <div className="flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-indigo-500" />
          <span>{event.venue}</span>
        </div>
      </div>
      <div className="flex items-center justify-between mt-4">
        <span className="text-lg font-bold text-indigo-600">
          {event.price == 0 ? 'Free' : `₹${event.price}`}
        </span>
        <Button onClick={() => openModal('viewEvent', event)} size="sm">
          Register
        </Button>
      </div>
    </div>
  </div>
);

const UserMyEvents = () => {
  const [myEvents, setMyEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- REFRESH LOGIC REMOVED ---
  const fetchMyEvents = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/my-events');
      setMyEvents(data);
    } catch (error) {
      console.error("Failed to fetch my events:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyEvents(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  const upcomingEvents = myEvents.filter(e => e.status !== 'Completed').length;
  const completedEvents = myEvents.filter(e => e.status === 'Completed').length;

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">My Events</h2>
      
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Total Events" value={myEvents.length} icon={<Calendar />} />
        <StatCard label="Upcoming Events" value={upcomingEvents} icon={<Clock />} />
        <StatCard label="Completed Events" value={completedEvents} icon={<CheckCircle />} />
      </div>

      {/* Event List */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-800">My Registrations</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {loading ? <p className="p-4">Loading...</p> : myEvents.map(event => (
            <div key={event.id} className="flex items-center justify-between p-4">
              <div>
                <h4 className="font-semibold text-gray-800">{event.title}</h4>
                <p className="text-sm text-gray-500">{new Date(event.event_date).toLocaleDateString()} at {event.event_time} - {event.venue}</p>
              </div>
              <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                event.registration_status === 'Approved' ? 'bg-blue-100 text-blue-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {event.registration_status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const UserFeedback = () => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [eventId, setEventId] = useState('');
  const [attendedEvents, setAttendedEvents] = useState([]);

  useEffect(() => {
    // Fetch user's completed events to populate the dropdown
    const fetchCompletedEvents = async () => {
      try {
        const data = await apiRequest('/my-events');
        // FIX: Filter by event 'status', not registration 'status'
        const completed = data.filter(e => e.status === 'Completed');
        setAttendedEvents(completed);
        if (completed.length > 0) {
          setEventId(completed[0].id); // Set default
        }
      } catch (error) {
        console.error("Failed to fetch completed events:", error);
      }
    };
    fetchCompletedEvents();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!eventId || rating === 0) {
      alert("Please select an event and provide a rating."); // Replace with UI message
      return;
    }
    try {
      await apiRequest('/feedback', 'POST', { eventId: parseInt(eventId), rating, comment });
      alert("Feedback submitted!"); // Replace with UI message
      setRating(0);
      setComment('');
    } catch (error) {
      console.error("Failed to submit feedback:", error);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Submit Feedback</h2>
      <div className="p-6 bg-white rounded-lg shadow-md">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="event" className="block text-sm font-medium text-gray-700">Select Event (Attended)</label>
            <select id="event" name="event" className="w-full mt-1 p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              value={eventId} onChange={e => setEventId(e.target.value)}
            >
              {attendedEvents.length === 0 ? (
                <option>No completed events found</option>
              ) : (
                attendedEvents.map(e => (
                  <option key={e.id} value={e.id}>{e.title}</option>
                ))
              )}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Rating</label>
            <div className="flex mt-1 space-x-1">
              {[1, 2, 3, 4, 5].map(star => (
                <Star
                  key={star}
                  onClick={() => setRating(star)}
                  className={`w-8 h-8 cursor-pointer ${
                    star <= rating ? 'text-yellow-400' : 'text-gray-300'
                  }`}
                  fill={star <= rating ? 'currentColor' : 'none'}
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="comment" className="block text-sm font-medium text-gray-700">Comments</label>
            <textarea
              id="comment"
              name="comment"
              rows="4"
              className="w-full mt-1 p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="What did you like or dislike?"
              value={comment}
              onChange={e => setComment(e.target.value)}
            ></textarea>
          </div>
          
          <Button type="submit">Submit Feedback</Button>
        </form>
      </div>
    </div>
  );
};

const UserSupport = ({ openModal }) => {
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- REFRESH LOGIC REMOVED ---
  const fetchQueries = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/my-queries');
      setQueries(data);
    } catch (error) {
      console.error("Failed to fetch queries:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueries(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  // Refresh queries when modal closes (in case a new one was created)
  const handleModalOpen = () => {
    openModal('newQuery');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-800">Support Queries</h2>
        <Button onClick={handleModalOpen}>
          <PlusSquare className="w-4 h-4 mr-2" />
          Create New Query
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-800">My Queries</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {loading ? <p className="p-4">Loading...</p> : queries.map(query => (
            <div key={query.id} className="flex items-center justify-between p-4">
              <div>
                <h4 className="font-semibold text-gray-800">{query.subject}</h4>
                <p className="text-sm text-gray-500">Last update: {new Date(query.lastupdate).toLocaleString()}</p>
              </div>
              <div className="flex items-center space-x-4">
                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                  query.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                  query.status === 'In Progress' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {query.status}
                </span>
                <Button variant="outline" size="sm" onClick={() => openModal('viewQuery', query)}>
                  <Eye className="w-4 h-4 mr-2" />
                  View
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- NEW USER SETTINGS PAGE ---
const UserSettings = ({ user, onProfileUpdate }) => {
  const [fullName, setFullName] = useState(user.full_name || '');
  const [email, setEmail] = useState(user.email || '');
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      const updatedUser = await apiRequest('/user/profile', 'PUT', { fullName, email });
      onProfileUpdate(updatedUser); // Update user state in App.js
      localStorage.setItem('user', JSON.stringify(updatedUser));
      alert("Profile updated!"); // Replace with UI message
    } catch (error) {
      console.error("Profile update failed:", error);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      alert("New passwords don't match!"); // Replace with UI message
      return;
    }
    try {
      await apiRequest('/user/password', 'PUT', { currentPassword, newPassword });
      alert("Password updated!"); // Replace with UI message
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (error) {
      console.error("Password update failed:", error);
      alert(`Error: ${error.message}`);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold text-gray-800">Settings</h2>
      
      {/* Profile Settings */}
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">Profile Information</h3>
        <form className="space-y-4" onSubmit={handleProfileSubmit}>
          <Input id="fullName" label="Full Name" value={fullName} onChange={e => setFullName(e.target.value)} />
          <Input id="email" type="email" label="Email Address" value={email} onChange={e => setEmail(e.target.value)} />
          <div className="text-right">
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </div>

      {/* Password Settings */}
      <div className="p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">Change Password</h3>
        <form className="space-y-4" onSubmit={handlePasswordSubmit}>
          <Input id="currentPassword" type="password" label="Current Password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
          <Input id="newPassword" type="password" label="New Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          <Input id="confirmNewPassword" type="password" label="Confirm New Password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} />
          <div className="text-right">
            <Button type="submit">Update Password</Button>
          </div>
        </form>
      </div>
    </div>
  );
};


// --- ADMIN DASHBOARD ---

const AdminWrapper = ({ children, page, setPage, handleLogout, user }) => {
  return (
    <div className="flex h-screen">
      {/* Admin Sidebar */}
      <nav className="w-64 bg-gray-900 text-gray-300 flex flex-col">
        <div className="flex items-center justify-center h-20 border-b border-gray-700">
          <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
        </div>
        <div className="flex-1 p-4 space-y-2 overflow-y-auto">
          <AdminSidebarLink icon={<LayoutDashboard />} label="Dashboard" active={page === 'admin/dashboard'} onClick={() => setPage('admin/dashboard')} />
          <AdminSidebarLink icon={<PlusSquare />} label="Create Event" active={page === 'admin/create'} onClick={() => setPage('admin/create')} />
          <AdminSidebarLink icon={<ListOrdered />} label="Manage Events" active={page === 'admin/manage'} onClick={() => setPage('admin/manage')} />
          <AdminSidebarLink icon={<Users />} label="Participants" active={page === 'admin/participants'} onClick={() => setPage('admin/participants')} />
          <AdminSidebarLink icon={<MessageSquare />} label="Support" active={page === 'admin/support'} onClick={() => setPage('admin/support')} />
          <AdminSidebarLink icon={<BarChart2 />} label="Analytics" active={page === 'admin/analytics'} onClick={() => setPage('admin/analytics')} />
          <AdminSidebarLink icon={<MessageCircle />} label="Feedback" active={page === 'admin/feedback'} onClick={() => setPage('admin/feedback')} />
          <AdminSidebarLink icon={<Settings />} label="Settings" active={page === 'admin/settings'} onClick={() => setPage('admin/settings')} />
        </div>
        <div className="p-4 border-t border-gray-700">
          <AdminSidebarLink icon={<LogOut />} label="Logout" onClick={handleLogout} />
        </div>
      </nav>
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Admin Header */}
        <header className="flex items-center justify-between h-20 px-8 bg-white border-b">
          <h2 className="text-2xl font-semibold text-gray-800">
            {page.split('/')[1].charAt(0).toUpperCase() + page.split('/')[1].slice(1)}
          </h2>
          <div className="flex items-center space-x-6">
            <Bell className="w-6 h-6 text-gray-500 cursor-pointer hover:text-indigo-600" />
            <Mail className="w-6 h-6 text-gray-500 cursor-pointer hover:text-indigo-600" />
            <AdminUserMenu user={user} onLogout={handleLogout} />
          </div>
        </header>
        
        {/* Page Content */}
        <main className="flex-1 p-8 overflow-y-auto bg-gray-100">
          {children}
        </main>
      </div>
    </div>
  );
};

const AdminSidebarLink = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center w-full px-4 py-3 space-x-3 text-sm font-medium rounded-lg ${
      active
        ? 'bg-indigo-600 text-white'
        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
    }`}
  >
    {React.cloneElement(icon, { className: 'w-5 h-5' })}
    <span>{label}</span>
  </button>
);

const AdminUserMenu = ({ user, onLogout }) => {
  return (
    <div className="relative">
      <button className="flex items-center space-x-2">
        <img
          className="w-10 h-10 rounded-full"
          src={`https://placehold.co/100x100/10b981/white?text=${user.email ? user.email[0].toUpperCase() : 'A'}`}
          alt="Admin avatar"
        />
        <div className="text-left">
          <div className="text-sm font-semibold text-gray-800">{user.full_name || 'Admin User'}</div>
          <div className="text-xs text-gray-500">{user.email || 'admin@example.com'}</div>
        </div>
        <ChevronDown className="w-4 h-4 text-gray-400" />
      </button>
      {/* Dropdown would be implemented here */}
    </div>
  );
};


const AdminDashboard = ({ setPage }) => {
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalRegistrations: 0,
    avgOccupancy: 0,
    pendingQueries: 0
  });
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [recentQueries, setRecentQueries] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- REFRESH LOGIC REMOVED ---
  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsData, eventsData, queriesData] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/events'),
        apiRequest('/support-queries')
      ]);
      setStats(statsData);
      setUpcomingEvents(eventsData.filter(e => e.status === 'Upcoming').slice(0, 3));
      setRecentQueries(queriesData.slice(0, 3));
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  if (loading) return <p>Loading dashboard...</p>;

  return (
    <div className="space-y-8">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Events" value={stats.totalEvents} icon={<Calendar />} />
        <StatCard label="Total Registrations" value={stats.totalRegistrations} icon={<Users />} />
        <StatCard label="Avg. Occupancy" value={`${stats.avgOccupancy}%`} icon={<Ticket />} />
        <StatCard label="Pending Queries" value={stats.pendingQueries} icon={<MessageSquare />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
            <div className="flex flex-wrap gap-4">
              <Button onClick={() => setPage('admin/create')}>
                <PlusSquare className="w-4 h-4 mr-2" /> Create New Event
              </Button>
              <Button onClick={() => setPage('admin/participants')} variant="outline">
                <Users className="w-4 h-4 mr-2" /> View Participants
              </Button>
              <Button onClick={() => setPage('admin/support')} variant="outline">
                <MessageSquare className="w-4 h-4 mr-2" /> Support Queries
              </Button>
            </div>
          </div>
          
          {/* Upcoming Events List */}
          <div className="bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-800 p-6 border-b">Upcoming Events</h3>
            <div className="divide-y divide-gray-200">
              {upcomingEvents.map(event => (
                <div key={event.id} className="flex items-center justify-between p-4">
                  <div>
                    <h4 className="font-semibold text-gray-800">{event.title}</h4>
                    <p className="text-sm text-gray-500">{new Date(event.event_date).toLocaleDateString()} at {event.event_time}</p>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Users2 className="w-4 h-4" />
                    <span>{event.registered} / {event.capacity}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 text-center border-t">
              <a href="#" onClick={() => setPage('admin/manage')} className="text-sm font-medium text-indigo-600 hover:text-indigo-500">View All Events</a>
            </div>
          </div>
        </div>
        
        {/* Side Cards: Recent Queries & Capacity Alerts */}
        <div className="space-y-6">
          {/* Recent Queries */}
          <div className="bg-white rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-800 p-6 border-b">Recent Queries</h3>
            <div className="divide-y divide-gray-200">
              {recentQueries.map(q => (
                <div key={q.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm text-gray-800">{q.subject}</h4>
                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                      q.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                      q.status === 'In Progress' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {q.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">From: {q.user_name}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- NEW ImageDropzone Component ---
const ImageDropzone = ({ currentImage, onFileChange }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState(currentImage);
  const fileInputRef = useRef(null);

  useEffect(() => {
    // Update preview if the currentImage prop changes (e.g., when editing an event)
    setPreview(currentImage);
  }, [currentImage]);

  const handleFile = (file) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result;
        setPreview(dataUrl);
        onFileChange(dataUrl); // Send base64 string to parent
      };
      reader.readAsDataURL(file);
    } else {
      // Handle non-image file error
      onFileChange(null); // Or show an error
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    handleFile(file);
  };

  const handleRemoveImage = () => {
    setPreview(null);
    onFileChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = ''; // Clear the file input
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700">Event Poster</label>
      {preview ? (
        // Show preview and remove button
        <div className="mt-1 relative">
          <img src={preview} alt="Event poster preview" className="w-full h-64 object-cover rounded-md" />
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={handleRemoveImage}
            className="absolute top-2 right-2"
          >
            <Trash2 className="w-4 h-4 mr-2" /> Remove
          </Button>
        </div>
      ) : (
        // Show dropzone
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md cursor-pointer
            ${isDragging ? 'bg-indigo-50 border-indigo-500' : 'bg-white hover:border-gray-400'}
          `}
        >
          <div className="space-y-1 text-center">
            <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
            <div className="flex text-sm text-gray-600">
              <span className="relative font-medium text-indigo-600">
                Upload a file
              </span>
              <p className="pl-1">or drag and drop</p>
            </div>
            <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            accept="image/png, image/jpeg, image/gif"
            className="sr-only"
          />
        </div>
      )}
    </div>
  );
};

const AdminCreateEvent = ({ eventToEdit, setPage, onClose, setNotification }) => {
  const isEditMode = !!eventToEdit;
  const [formData, setFormData] = useState({
    title: eventToEdit?.title || '',
    organizer: eventToEdit?.organizer || '',
    description: eventToEdit?.description || '',
    category: eventToEdit?.category || 'Technical',
    status: eventToEdit?.status || 'Upcoming',
    event_date: eventToEdit?.event_date ? eventToEdit.event_date.split('T')[0] : '', // Format for date input
    event_time: eventToEdit?.event_time || '',
    venue: eventToEdit?.venue || '',
    capacity: eventToEdit?.capacity || 100,
    price: eventToEdit?.price || 0,
    poster_url: eventToEdit?.poster_url || null, // Changed to null
  });

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleFileChange = (dataUrl) => {
    setFormData(prev => ({ ...prev, poster_url: dataUrl }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEditMode) {
        await apiRequest(`/events/${eventToEdit.id}`, 'PUT', formData);
        setNotification({ type: 'success', message: 'Event updated successfully!' });
      } else {
        await apiRequest('/events', 'POST', formData);
        setNotification({ type: 'success', message: 'Event created successfully!' });
      }
      if (onClose) onClose(); // Close modal if editing
      if (setPage) setPage('admin/manage'); // Redirect after creation
    } catch (error) {
      console.error("Failed to save event:", error);
      setNotification({ type: 'error', message: 'Failed to save event.' });
    }
  };
  
  return (
    <div className={`${isEditMode ? '' : 'max-w-4xl mx-auto'} space-y-6`}>
      {!isEditMode && (
        <h2 className="text-3xl font-bold text-gray-800">
          {isEditMode ? 'Edit Event' : 'Create New Event'}
        </h2>
      )}
      <div className="p-6 bg-white rounded-lg shadow-md">
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input id="title" label="Event Title" value={formData.title} onChange={handleChange} required />
            <Input id="organizer" label="Organizer" value={formData.organizer} onChange={handleChange} />
          </div>
          
          <Input id="description" label="Description" type="textarea" value={formData.description} onChange={handleChange} />
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Input id="category" label="Category" type="select" value={formData.category} onChange={handleChange}>
              <option>Technical</option>
              <option>Cultural</option>
              <option>Sports</option>
              <option>Workshop</option>
              <option>Seminar</option>
            </Input>
            <Input id="status" label="Status" type="select" value={formData.status} onChange={handleChange}>
              <option>Upcoming</option>
              <option>Ongoing</option>
              <option>Completed</option>
            </Input>
            <Input id="event_date" label="Date" type="date" value={formData.event_date} onChange={handleChange} required />
            <Input id="event_time" label="Time" type="time" value={formData.event_time} onChange={handleChange} required />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Input id="venue" label="Venue" value={formData.venue} onChange={handleChange} required />
            <Input id="capacity" label="Max Capacity" type="number" value={formData.capacity} onChange={handleChange} required />
            <Input id="price" label="Ticket Price (₹)" type="number" value={formData.price} onChange={handleChange} required />
          </div>
          
          {/* --- THIS IS THE NEW COMPONENT --- */}
          <ImageDropzone 
            currentImage={formData.poster_url}
            onFileChange={handleFileChange}
          />
          {/* --- END OF NEW COMPONENT --- */}
          
          <div className="flex justify-end space-x-4">
            {isEditMode && (
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
            )}
            <Button type="submit">
              {isEditMode ? 'Save Changes' : 'Create Event'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AdminManageEvents = ({ openModal }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // --- REFRESH LOGIC REMOVED ---
  const fetchEvents = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/events');
      setEvents(data);
    } catch (error) {
      console.error("Failed to fetch events:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  const handleDelete = async (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) { // Replace with custom modal
      try {
        await apiRequest(`/events/${eventId}`, 'DELETE');
        fetchEvents(); // Re-fetch events
      } catch (error) {
        console.error("Failed to delete event:", error);
      }
    }
  };
  
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Manage Events</h2>
      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="flex-1">
          <Input id="search-events" placeholder="Search by name or organizer..." />
        </div>
        <Input id="filter-category" type="select" defaultValue="All">
          <option>All</option>
          <option>Technical</option>
          <option>Cultural</option>
          <option>Sports</option>
          <option>Workshop</option>
          <option>Seminar</option>
        </Input>
        <Input id="filter-status" type="select" defaultValue="All">
          <option>All Status</option>
          <option>Upcoming</option>
          <option>Ongoing</option>
          <option>Completed</option>
        </Input>
      </div>

      {/* Event Cards Grid */}
      {loading ? <p>Loading events...</p> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map(event => (
            <AdminEventCard key={event.id} event={event} openModal={openModal} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
};

const AdminEventCard = ({ event, openModal, onDelete }) => (
  <div className="bg-white rounded-lg shadow-md overflow-hidden">
    <img src={event.poster_url || 'https://placehold.co/600x400/6366f1/white?text=Event'} alt={event.title} className="w-full h-48 object-cover" />
    <div className="p-4">
      <div className="flex justify-between items-start">
        <h3 className="text-xl font-bold text-gray-800">{event.title}</h3>
        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
          event.status === 'Upcoming' ? 'bg-blue-100 text-blue-800' :
          event.status === 'Ongoing' ? 'bg-yellow-100 text-yellow-800' :
          'bg-gray-100 text-gray-800'
        }`}>
          {event.status}
        </span>
      </div>
      <p className="text-sm text-gray-500 mt-1">{event.category}</p>
      
      <div className="mt-2 space-y-1 text-sm text-gray-600">
        <div className="flex items-center space-x-2">
          <CalendarDays className="w-4 h-4 text-indigo-500" />
          <span>{new Date(event.event_date).toLocaleDateString()} at {event.event_time}</span>
        </div>
        <div className="flex items-center space-x-2">
          <MapPin className="w-4 h-4 text-indigo-500" />
          <span>{event.venue}</span>
        </div>
        <div className="flex items-center space-x-2">
          <Users2 className="w-4 h-4 text-indigo-500" />
          <span>{event.registered || 0} / {event.capacity} Registered</span>
        </div>
      </div>

      <div className="flex items-center justify-end space-x-2 mt-4">
        <Button variant="outline" size="sm" onClick={() => openModal('editEvent', event)}>
          <Edit className="w-4 h-4 mr-2" /> Edit
        </Button>
        <Button variant="danger" size="sm" onClick={() => onDelete(event.id)}>
          <Trash2 className="w-4 h-4 mr-2" /> Delete
        </Button>
      </div>
    </div>
  </div>
);

const AdminParticipants = () => {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- REFRESH LOGIC REMOVED ---
  const fetchParticipants = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/participants');
      setParticipants(data);
    } catch (error) {
      console.error("Failed to fetch participants:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParticipants(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  const handleStatusUpdate = async (id, status) => {
    try {
      await apiRequest(`/participants/${id}`, 'PUT', { status });
      fetchParticipants(); // Refresh list
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Participants</h2>
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Total Registrations" value={participants.length} icon={<Users />} />
        <StatCard label="Approved" value={participants.filter(p => p.status === 'Approved').length} icon={<CheckCircle />} />
        <StatCard label="Pending" value={participants.filter(p => p.status === 'Pending').length} icon={<AlertTriangle />} />
      </div>

      {/* Participants Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-4 flex justify-between items-center border-b">
          <h3 className="text-lg font-semibold text-gray-800">All Participants</h3>
          <Button variant="outline">
            <FileText className="w-4 h-4 mr-2" /> Export CSV
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Event</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan="5" className="p-4 text-center">Loading...</td></tr>
              ) : (
                participants.map(p => (
                  <tr key={p.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{p.full_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{p.event}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{p.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                        p.status === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      {p.status === 'Pending' && (
                        <>
                          <Button size="sm" variant="success" onClick={() => handleStatusUpdate(p.id, 'Approved')}>Approve</Button>
                          {/* <Button size="sm" variant="danger">Reject</Button> */}
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const AdminSupport = ({ openModal }) => {
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);

  // --- REFRESH LOGIC REMOVED ---
  const fetchAllQueries = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/support-queries');
      setQueries(data);
    } catch (error) {
      console.error("Failed to fetch all queries:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllQueries(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Support Queries</h2>

      {/* Query List */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-800">Inbox</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {loading ? <p className="p-4">Loading...</p> : queries.map(query => (
            <div key={query.id} className="flex items-center justify-between p-4">
              <div>
                <h4 className="font-semibold text-gray-800">{query.subject}</h4>
                <p className="text-sm text-gray-500">From: {query.user_name} | Last update: {new Date(query.lastupdate).toLocaleString()}</p>
              </div>
              <div className="flex items-center space-x-4">
                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                  query.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                  query.status === 'In Progress' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {query.status}
                </span>
                <Button variant="outline" size="sm" onClick={() => openModal('viewQuery', query)}>
                  <Eye className="w-4 h-4 mr-2" />
                  View & Reply
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// --- NEW ADMIN FEEDBACK PAGE ---
const AdminFeedback = () => {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeedback = async () => {
      try {
        setLoading(true);
        const data = await apiRequest('/admin/feedback');
        setFeedbacks(data);
      } catch (error) {
        console.error("Failed to fetch feedback:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchFeedback();
  }, []);

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Event Feedback</h2>
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="text-lg font-semibold text-gray-800">User Reviews</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {loading ? (
            <p className="p-4 text-center">Loading feedback...</p>
          ) : feedbacks.length === 0 ? (
            <p className="p-4 text-center text-gray-500">No feedback submitted yet.</p>
          ) : (
            feedbacks.map((item) => (
              <div key={item.id} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold text-gray-800">{item.event_title}</h4>
                    <p className="text-sm text-gray-500">By {item.user_name} on {new Date(item.submitted_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${i < item.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-gray-700 mt-2">{item.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// --- NEW ADMIN ANALYTICS PAGE ---
const AdminAnalytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- REFRESH LOGIC REMOVED ---
  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/admin/analytics');
      setAnalytics(data);
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(); // Fetch once on mount
  }, []);
  // --- END REFRESH LOGIC ---

  if (loading || !analytics) return <p>Loading analytics...</p>;

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Analytics</h2>

      {/* Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard label="Top Event" value={analytics.eventAnalytics[0]?.event_title || 'N/A'} icon={<BarChart />} />
        <StatCard label="Total Registrations" value={analytics.eventAnalytics.reduce((acc, e) => acc + parseInt(e.registration_count, 10), 0)} icon={<Users />} />
        <StatCard label="Total New Users (30d)" value={analytics.userSignups.reduce((acc, u) => acc + parseInt(u.count, 10), 0)} icon={<User />} />
      </div>

      {/* Charts (Mocked with tables for now) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Registrations */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Event Registrations</h3>
          <div className="overflow-y-auto max-h-96">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Registrations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {analytics.eventAnalytics.map(event => (
                  <tr key={event.event_id}>
                    <td className="px-4 py-2 text-sm text-gray-800">{event.event_title}</td>
                    <td className="px-4 py-2 text-sm text-gray-800">{event.registration_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* In a real app, you'd replace this table with a <BarChart> from recharts */}
        </div>

        {/* User Signups */}
        <div className="p-6 bg-white rounded-lg shadow-md">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">New Users (Last 30 Days)</h3>
           <div className="overflow-y-auto max-h-96">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">New Users</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {analytics.userSignups.map(day => (
                  <tr key={day.signup_date}>
                    <td className="px-4 py-2 text-sm text-gray-800">{new Date(day.signup_date).toLocaleDateString()}</td>
                    <td className="px-4 py-2 text-sm text-gray-800">{day.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* In a real app, you'd replace this table with a <LineChart> from recharts */}
        </div>
      </div>
    </div>
  );
};

// --- NEW ADMIN SETTINGS PAGE ---
const AdminSettings = ({ user, onProfileUpdate }) => {
  // This component can be identical to UserSettings for profile/password changes.
  // You could add admin-specific settings here, like site-wide toggles.
  return (
    <UserSettings user={user} onProfileUpdate={onProfileUpdate} />
    // Add more admin-specific settings below
  );
};


// --- MODALS ---

const Modal = ({ children, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    <div className="relative w-full max-w-lg p-6 bg-white rounded-lg shadow-xl m-4 max-h-[90vh]">
      <button
        onClick={onClose}
        className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
      >
        <XCircle className="w-6 h-6" />
      </button>
      {children}
    </div>
  </div>
);

const NewQueryForm = ({ onClose }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/support-queries', 'POST', { subject, message });
      alert("Query submitted!"); // Replace with UI message
      onClose();
      // Need to trigger a refetch on UserSupport page
    } catch (error) {
      console.error("Failed to submit query:", error);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <h3 className="text-xl font-semibold text-gray-800">Create New Query</h3>
      <Input id="subject" label="Subject" placeholder="e.g., Refund Request" value={subject} onChange={e => setSubject(e.target.value)} required />
      <Input id="message" label="Message" type="textarea" placeholder="Describe your issue in detail..." value={message} onChange={e => setMessage(e.target.value)} required />
      <div className="flex justify-end space-x-2">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">Submit Query</Button>
      </div>
    </form>
  );
};

const ViewQueryModal = ({ queryId, userRole, onClose }) => {
  const [queryData, setQueryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState('');

  const fetchQueryDetails = async () => {
    try {
      setLoading(true);
      const data = await apiRequest(`/support-queries/${queryId}`);
      setQueryData(data);
    } catch (error) {
      console.error("Failed to fetch query details:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueryDetails();
  }, [queryId]);

  const handleReply = async () => {
    try {
      await apiRequest(`/support-queries/${queryId}/reply`, 'POST', { message: reply });
      setReply('');
      fetchQueryDetails(); // Refresh messages
    } catch (error) {
      console.error("Failed to send reply:", error);
    }
  };

  const handleStatusChange = async (status) => {
    try {
      await apiRequest(`/support-queries/${queryId}/status`, 'PUT', { status });
      fetchQueryDetails(); // Refresh status
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  if (loading || !queryData) return <p>Loading query...</p>;

  return (
    <div className="space-y-4 max-h-[80vh] flex flex-col">
      <h3 className="text-xl font-semibold text-gray-800">{queryData.details.subject}</h3>
      
      {/* Message History */}
      <div className="flex-1 space-y-4 p-4 bg-gray-100 rounded-lg overflow-y-auto">
        {queryData.messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.sender_role === 'user' ? 'justify-start' : 'justify-end'}`}>
            <div className={`p-3 rounded-lg max-w-xs ${
              msg.sender_role === 'user' ? 'bg-white shadow' : 'bg-indigo-500 text-white'
            }`}>
              <p className="text-sm">{msg.message}</p>
              <p className="text-xs text-right mt-1 opacity-70">{new Date(msg.sent_at).toLocaleTimeString()}</p>
            </div>
          </div>
        ))}
      </div>
      
      {/* Reply Box */}
      <div className="space-y-2">
        <Input id="reply" label="Your Reply" type="textarea" placeholder="Type your reply..." value={reply} onChange={e => setReply(e.target.value)} />
        <div className="flex justify-between items-center">
          {userRole === 'admin' && (
            <div className="flex space-x-2">
              <Button size="sm" variant="success" onClick={() => handleStatusChange('Resolved')}>Mark as Resolved</Button>
              <Button size="sm" variant="outline" onClick={() => handleStatusChange('In Progress')}>Mark as In Progress</Button>
            </div>
          )}
          <Button onClick={handleReply} disabled={!reply}>
            <Send className="w-4 h-4 mr-2" /> Send Reply
          </Button>
        </div>
      </div>
    </div>
  );
};

const EventDetailsModal = ({ event, onClose, setNotification }) => {
  
  const handleRegister = async () => {
    try {
      await apiRequest(`/events/${event.id}/register`, 'POST');
      setNotification({ type: 'success', message: 'Registration successful!' });
      onClose();
    } catch (error) {
      console.error("Registration failed:", error);
      setNotification({ type: 'error', message: error.message || 'Registration failed.' });
    }
  };

  return (
    <div className="space-y-4 max-h-[80vh] flex flex-col">
      <img src={event.poster_url || 'https://placehold.co/600x400/6366f1/white?text=Event'} alt={event.title} className="w-full h-64 object-cover rounded-lg" />
      <h3 className="text-2xl font-bold text-gray-800">{event.title}</h3>
      
      <div className="flex-1 space-y-3 text-gray-600 overflow-y-auto">
        <p>{event.description || 'No description provided.'}</p>
        <div className="grid grid-cols-2 gap-2">
          <InfoItem icon={<CalendarDays />} label="Date & Time" value={`${new Date(event.event_date).toLocaleDateString()} at ${event.event_time}`} />
          <InfoItem icon={<MapPin />} label="Venue" value={event.venue} />
          <InfoItem icon={<User />} label="Organizer" value={event.organizer} />
          <InfoItem icon={<Users2 />} label="Capacity" value={`${event.registered || 0} / ${event.capacity} registered`} />
        </div>
      </div>
      
      <div className="flex justify-between items-center pt-4 border-t">
        <span className="text-2xl font-bold text-indigo-600">
          {event.price == 0 ? 'Free' : `₹${event.price}`}
        </span>
        <Button size="lg" onClick={handleRegister}>Confirm Registration</Button>
      </div>
    </div>
  );
};

const InfoItem = ({ icon, label, value }) => (
  <div className="flex items-start space-x-2">
    <div className="flex-shrink-0 mt-1">{React.cloneElement(icon, { className: 'w-5 h-5 text-indigo-500' })}</div>
    <div>
      <h4 className="text-sm font-semibold text-gray-800">{label}</h4>
      <p className="text-sm text-gray-600">{value}</p>
    </div>
  </div>
);

// --- SHARED COMPONENTS ---

const Input = ({ id, label, type = 'text', placeholder, children, ...props }) => (
  <div>
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
    )}
    {type === 'textarea' ? (
      <textarea
        id={id}
        name={id}
        rows="4"
        className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
        placeholder={placeholder}
        {...props}
      ></textarea>
    ) : type === 'select' ? (
      <select
        id={id}
        name={id}
        className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
        {...props}
      >
        {children}
      </select>
    ) : (
      <input
        type={type}
        id={id}
        name={id}
        className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
        placeholder={placeholder}
        {...props}
      />
    )}
  </div>
);

const Button = ({ children, onClick, type = 'button', variant = 'primary', size = 'md', fullWidth = false, ...props }) => {
  const baseStyle = 'inline-flex items-center justify-center font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500',
    outline: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-indigo-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    success: 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''}`}
      {...props}
    >
      {children}
    </button>
  );
};

const StatCard = ({ label, value, icon }) => (
  <div className="p-6 bg-white rounded-lg shadow-md flex items-center justify-between">
    <div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="text-3xl font-bold text-gray-800">{value}</p>
    </div>
    <div className="p-3 bg-indigo-100 rounded-full text-indigo-600">
      {React.cloneElement(icon, { className: 'w-6 h-6' })}
    </div>
  </div>
);