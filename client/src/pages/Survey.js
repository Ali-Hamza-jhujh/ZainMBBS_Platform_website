import React, { useState, useEffect } from 'react';

import { useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

import axios from 'axios';

import toast from 'react-hot-toast';

import { FiCheckCircle, FiStar } from 'react-icons/fi';

import { motion } from 'framer-motion';

import Seo from '../components/Seo';



const SATISFACTION_OPTIONS = [

  { value: 'Very satisfied', emoji: '😍', label: 'Love it', color: 'from-emerald-500 to-green', ring: 'ring-emerald-400' },

  { value: 'Satisfied', emoji: '🙂', label: 'Good', color: 'from-blue-500 to-primary', ring: 'ring-blue-400' },

  { value: 'Neutral', emoji: '😐', label: 'Okay', color: 'from-amber-400 to-amber', ring: 'ring-amber-400' },

  { value: 'Unsatisfied', emoji: '😞', label: 'Needs work', color: 'from-rose-500 to-danger', ring: 'ring-rose-400' }

];



const DEFAULT_SUBJECTS = [

  'Biology', 'Chemistry', 'Physics', 'English', 'Logical Reasoning',

  'Anatomy', 'Physiology', 'Biochemistry', 'Pathology', 'Pharmacology', 'Microbiology'

];



const Survey = () => {

  const navigate = useNavigate();

  const { user } = useAuth();

  const [surveyMeta, setSurveyMeta] = useState(null);

  const [submitted, setSubmitted] = useState(false);

  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({

    satisfaction: '',

    subjectFeedback: [],

    suggestions: '',

    rating: 0,

    wouldRecommend: null

  });



  useEffect(() => {

    checkEligibility();

  }, []);



  const checkEligibility = async () => {

    try {

      const { data } = await axios.get('/survey/check');

      setSurveyMeta(data);

      if (data.hasSubmitted) setSubmitted(true);

      setLoading(false);

    } catch (error) {

      console.error('Error checking eligibility:', error);

      setLoading(false);

    }

  };



  const questions = surveyMeta?.config?.questions || [];

  const canSubmit = surveyMeta?.canSubmit;



  const handleSatisfactionSelect = (value) => {

    setFormData({ ...formData, satisfaction: value });

  };



  const handleSubjectToggle = (subject) => {

    const current = [...formData.subjectFeedback];

    const index = current.indexOf(subject);

    if (index > -1) current.splice(index, 1);

    else current.push(subject);

    setFormData({ ...formData, subjectFeedback: current });

  };



  const handleSubmit = async (e) => {

    e.preventDefault();



    if (!formData.satisfaction) {

      toast.error('Please select how satisfied you are');

      return;

    }



    if (!formData.rating) {

      toast.error('Please rate our quiz and test features');

      return;

    }



    if (formData.wouldRecommend === null) {

      toast.error('Please tell us if you would recommend MedPrep Pakistan');

      return;

    }



    setSubmitting(true);

    try {

      const { data } = await axios.post('/survey/submit', formData);

      toast.success(data.message);

      setSubmitted(true);

    } catch (error) {

      const message =

        error.response?.data?.errors?.[0]?.message ||

        error.response?.data?.message ||

        'Failed to submit survey';

      toast.error(message);

    } finally {

      setSubmitting(false);

    }

  };



  const renderQuestion = (q, index) => {

    if (q.type === 'satisfaction') {

      return (

        <div key={q.id}>

          <label className="mb-5 block text-lg font-bold text-gray-800">

            {index + 1}. {q.question}

          </label>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">

            {SATISFACTION_OPTIONS.map((level) => (

              <motion.button

                key={level.value}

                type="button"

                whileHover={{ scale: 1.04, y: -2 }}

                whileTap={{ scale: 0.96 }}

                onClick={() => handleSatisfactionSelect(level.value)}

                className={`rounded-2xl border-2 p-5 transition-all ${

                  formData.satisfaction === level.value

                    ? `border-transparent bg-gradient-to-br ${level.color} text-white shadow-xl ring-4 ${level.ring} ring-opacity-40`

                    : 'border-gray-100 bg-gray-50/80 hover:border-gray-200 hover:bg-white'

                }`}

              >

                <div className="mb-2 text-4xl">{level.emoji}</div>

                <div className={`text-sm font-bold ${formData.satisfaction === level.value ? 'text-white' : 'text-gray-700'}`}>

                  {level.label}

                </div>

              </motion.button>

            ))}

          </div>

        </div>

      );

    }



    if (q.type === 'multiselect') {

      const options = q.options || DEFAULT_SUBJECTS;

      return (

        <div key={q.id}>

          <label className="mb-4 block text-lg font-bold text-gray-800">

            {index + 1}. {q.question}

            <span className="ml-2 text-sm font-normal text-gray-500">(Select all that apply)</span>

          </label>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">

            {options.map((subject) => (

              <motion.button

                key={subject}

                type="button"

                whileHover={{ scale: 1.02 }}

                whileTap={{ scale: 0.98 }}

                onClick={() => handleSubjectToggle(subject)}

                className={`rounded-xl border-2 p-3 text-left transition-all ${

                  formData.subjectFeedback.includes(subject)

                    ? 'border-primary bg-primary/5 font-semibold text-primary shadow-sm'

                    : 'border-gray-100 bg-white hover:border-gray-200'

                }`}

              >

                <div className="flex items-center justify-between">

                  <span className="text-sm">{subject}</span>

                  {formData.subjectFeedback.includes(subject) && (

                    <FiCheckCircle className="h-5 w-5 text-primary" />

                  )}

                </div>

              </motion.button>

            ))}

          </div>

        </div>

      );

    }



    if (q.type === 'rating') {

      const max = q.max || 5;

      return (

        <div key={q.id}>

          <label className="mb-4 block text-lg font-bold text-gray-800">

            {index + 1}. {q.question}

          </label>

          <div className="flex flex-wrap items-center gap-2">

            {Array.from({ length: max }, (_, i) => i + 1).map((star) => (

              <button

                key={star}

                type="button"

                onClick={() => setFormData({ ...formData, rating: star })}

                className={`rounded-xl p-2 transition-all ${

                  formData.rating >= star ? 'text-amber scale-110' : 'text-gray-300 hover:text-amber/60'

                }`}

              >

                <FiStar className={`h-9 w-9 ${formData.rating >= star ? 'fill-amber' : ''}`} />

              </button>

            ))}

            {formData.rating > 0 && (

              <span className="ml-2 text-sm font-semibold text-gray-600">{formData.rating} / {max}</span>

            )}

          </div>

        </div>

      );

    }



    if (q.type === 'recommend') {

      return (

        <div key={q.id}>

          <label className="mb-4 block text-lg font-bold text-gray-800">

            {index + 1}. {q.question}

          </label>

          <div className="flex gap-4">

            {[

              { value: true, label: 'Yes, definitely!', emoji: '👍' },

              { value: false, label: 'Not yet', emoji: '👎' }

            ].map((opt) => (

              <motion.button

                key={String(opt.value)}

                type="button"

                whileHover={{ scale: 1.03 }}

                whileTap={{ scale: 0.97 }}

                onClick={() => setFormData({ ...formData, wouldRecommend: opt.value })}

                className={`flex flex-1 items-center justify-center gap-2 rounded-xl border-2 px-4 py-4 font-semibold transition-all ${

                  formData.wouldRecommend === opt.value

                    ? 'border-primary bg-primary/10 text-primary shadow-md'

                    : 'border-gray-100 bg-gray-50 hover:border-gray-200'

                }`}

              >

                <span className="text-2xl">{opt.emoji}</span>

                {opt.label}

              </motion.button>

            ))}

          </div>

        </div>

      );

    }



    if (q.type === 'text') {

      return (

        <div key={q.id}>

          <label className="mb-4 block text-lg font-bold text-gray-800">

            {index + 1}. {q.question}

            {!q.required && <span className="ml-2 text-sm font-normal text-gray-500">(Optional)</span>}

          </label>

          <textarea

            value={formData.suggestions}

            onChange={(e) => setFormData({ ...formData, suggestions: e.target.value })}

            rows="4"

            maxLength={q.maxLength || 1000}

            placeholder={q.placeholder || 'Share your thoughts…'}

            className="w-full resize-none rounded-xl border-2 border-gray-100 px-4 py-3 outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"

          />

          <p className="mt-2 text-sm text-gray-500">

            {formData.suggestions.length}/{q.maxLength || 1000} characters

          </p>

        </div>

      );

    }



    return null;

  };



  if (loading) {

    return (

      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50/30">

        <div className="h-16 w-16 animate-spin rounded-full border-b-2 border-t-2 border-primary" />

      </div>

    );

  }



  if (submitted) {

    return (

      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-emerald-50/30 p-4">

        <Seo title="Survey Submitted" />

        <motion.div

          initial={{ opacity: 0, scale: 0.9 }}

          animate={{ opacity: 1, scale: 1 }}

          className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl"

        >

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green/10">

            <span className="text-4xl">🎉</span>

          </div>

          <h2 className="mb-4 text-2xl font-bold text-gray-800">Thank You!</h2>

          <p className="mb-6 text-gray-600">

            Your feedback helps us improve notes, books, and quizzes for every MedPrep Pakistan student.

          </p>

          <div className="space-y-3">

            <button

              onClick={() => navigate(user.role === 'mdcat' ? '/mdcat/dashboard' : '/mbbs/dashboard')}

              className="w-full rounded-xl bg-gradient-to-r from-primary to-purple px-8 py-3 font-semibold text-white transition-all hover:shadow-lg"

            >

              Back to Dashboard

            </button>

            <button

              onClick={() => navigate('/survey/dashboard')}

              className="w-full rounded-xl border-2 border-gray-200 px-8 py-3 font-semibold text-gray-700 transition-all hover:bg-gray-50"

            >

              View Survey Results

            </button>

          </div>

        </motion.div>

      </div>

    );

  }



  if (!canSubmit && !surveyMeta?.isOpen) {

    return (

      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50/30 p-4">

        <Seo title="Student Survey" />

        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-xl">

          <div className="mb-4 text-5xl">📋</div>

          <h2 className="mb-3 text-xl font-bold text-gray-800">Survey Not Open</h2>

          <p className="mb-6 text-gray-600">

            {surveyMeta?.message || 'The monthly survey is not available right now. Check back when admin publishes it.'}

          </p>

          <button

            onClick={() => navigate(user.role === 'mdcat' ? '/mdcat/dashboard' : '/mbbs/dashboard')}

            className="rounded-xl bg-primary px-6 py-2.5 font-semibold text-white"

          >

            Go to Dashboard

          </button>

        </div>

      </div>

    );

  }



  return (

    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 py-10">

      <Seo title="Monthly Student Survey" description="Share feedback on MedPrep Pakistan study materials and quizzes." />

      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">

        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="mb-8 text-center">

          <span className="mb-3 inline-block rounded-full bg-primary/10 px-4 py-1 text-xs font-bold uppercase tracking-wider text-primary">

            MedPrep Pakistan

          </span>

          <h1 className="mb-2 text-3xl font-bold text-gray-900">

            {surveyMeta?.config?.title || 'Monthly Student Survey'}

          </h1>

          <p className="text-gray-600">

            {surveyMeta?.config?.welcomeMessage ||

              'Help us improve your MDCAT & MBBS preparation — takes about 2 minutes.'}

          </p>

          {surveyMeta?.daysLeft > 0 && (

            <p className="mt-2 text-sm font-medium text-amber-700">

              {surveyMeta.daysLeft} day{surveyMeta.daysLeft === 1 ? '' : 's'} left this month

            </p>

          )}

        </motion.div>



        <motion.div

          initial={{ opacity: 0, y: 20 }}

          animate={{ opacity: 1, y: 0 }}

          transition={{ delay: 0.15 }}

          className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl shadow-primary/5"

        >

          <div className="h-1.5 bg-gradient-to-r from-primary via-purple to-amber" />

          <form onSubmit={handleSubmit} className="space-y-10 p-8">

            {(questions.length > 0 ? questions : [

              { id: 'satisfaction', type: 'satisfaction', question: 'How satisfied are you with the study materials on MedPrep Pakistan?' },

              { id: 'subjects', type: 'multiselect', question: 'Which subjects need more notes or practice material?' },

              { id: 'rating', type: 'rating', question: 'How would you rate our quizzes and test preparation features?', max: 5 },

              { id: 'recommend', type: 'recommend', question: 'Would you recommend MedPrep Pakistan to a fellow student?' },

              { id: 'suggestions', type: 'text', question: 'Any suggestions to help us improve?', required: false }

            ]).map((q, i) => renderQuestion(q, i))}



            <motion.button

              whileHover={{ scale: 1.01 }}

              whileTap={{ scale: 0.99 }}

              type="submit"

              disabled={submitting}

              className="w-full rounded-xl bg-gradient-to-r from-primary via-purple to-primary-dark py-4 text-lg font-bold text-white shadow-lg transition-all hover:shadow-xl disabled:opacity-60"

            >

              {submitting ? 'Submitting…' : 'Submit Survey ✨'}

            </motion.button>

          </form>

        </motion.div>



        <p className="mt-6 text-center text-sm text-gray-500">

          One submission per month · Your responses are confidential

        </p>

      </div>

    </div>

  );

};



export default Survey;

