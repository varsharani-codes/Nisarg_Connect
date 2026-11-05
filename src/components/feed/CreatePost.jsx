import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Image as ImageIcon, Leaf, Send, LogIn, X, AlertCircle } from 'lucide-react';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';

export const CreatePost = () => {
  const { user, addPost } = useAppContext();
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);

  const categories = [
    'General',
    'Climate Change',
    'Plastic Pollution',
    'Deforestation',
    'Water Conservation',
    'Renewable Energy',
    'Wildlife Protection'
  ];

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg('');

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPEG, PNG, WEBP, GIF, SVG).');
      return;
    }

    // 10 MB limit for post images
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setErrorMsg('Selected image exceeds 10 MB. Please pick a smaller photo.');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleRemoveImage = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedContent = content.trim();
    if (!trimmedContent) {
      setErrorMsg('Please write something before publishing.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await addPost({
        content: trimmedContent,
        category,
        imageFile: selectedFile,
      });

      if (error) {
        setErrorMsg(error.message || 'Failed to save post to Supabase.');
      } else {
        // Reset form upon successful database confirmation
        setContent('');
        setCategory('General');
        handleRemoveImage();
      }
    } catch (err) {
      setErrorMsg(err.message || 'An unexpected error occurred while publishing.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <Card className="mb-8 p-5 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-eco-100 dark:bg-eco-900/40 flex items-center justify-center text-eco-600 dark:text-eco-400 shrink-0">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">Join the Conversation</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Sign in to share your environmental actions and connect with others.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Link to="/login" className="flex-1 sm:flex-initial">
              <Button size="sm" className="w-full text-xs gap-1.5">
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="flex-1 sm:flex-initial">
              <Button variant="outline" size="sm" className="w-full text-xs">
                Register
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="mb-8 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] p-5 sm:p-6 shadow-xs">
      <form onSubmit={handleSubmit}>
        {/* Error alert banner */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-2 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg('')}
              className="text-xs font-semibold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex gap-4 mb-3">
          <Avatar src={user.avatar} alt={user.name} />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share your environmental thoughts, actions, or cleanup projects..."
            disabled={isSubmitting}
            className="w-full resize-none border-none bg-transparent focus:ring-0 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-base sm:text-lg min-h-[90px] disabled:opacity-60"
          />
        </div>

        {/* Selected image preview */}
        {previewUrl && (
          <div className="relative mb-4 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 group max-h-72 bg-slate-100 dark:bg-slate-900">
            <img 
              src={previewUrl} 
              alt="Selected upload preview" 
              className="w-full h-full object-cover max-h-72" 
            />
            <button
              type="button"
              onClick={handleRemoveImage}
              disabled={isSubmitting}
              className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white transition-all shadow-md"
              title="Remove photo"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-md bg-black/60 text-white text-[11px] backdrop-blur-sm truncate max-w-[80%]">
              {selectedFile?.name} ({(selectedFile?.size / 1024).toFixed(0)} KB)
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImageSelect}
              accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
              className="hidden"
              disabled={isSubmitting}
            />
            <Button 
              type="button" 
              variant="ghost" 
              size="icon" 
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
              className="text-eco-600 dark:text-eco-400 hover:bg-eco-50 dark:hover:bg-eco-950/40"
              title="Attach photo"
            >
              <ImageIcon className="w-5 h-5" />
            </Button>
            
            <div className="relative flex items-center group">
              <div className="absolute left-3 pointer-events-none">
                <Leaf className="w-4 h-4 text-eco-600 dark:text-eco-400" />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={isSubmitting}
                className="pl-9 pr-8 py-1.5 text-xs sm:text-sm bg-eco-50 dark:bg-eco-900/40 text-eco-800 dark:text-eco-200 border-none rounded-full appearance-none focus:ring-2 focus:ring-eco-500 cursor-pointer disabled:opacity-60"
              >
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          
          <Button 
            type="submit" 
            disabled={!content.trim() || isSubmitting} 
            className="rounded-full px-5 sm:px-6 gap-2 text-xs sm:text-sm"
          >
            {isSubmitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Publishing...</span>
              </>
            ) : (
              <>
                <span>Post</span>
                <Send className="w-3.5 h-3.5" />
              </>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
};
