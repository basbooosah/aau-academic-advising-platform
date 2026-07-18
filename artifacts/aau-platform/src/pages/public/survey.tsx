import React, { useState, useEffect } from "react";
import { useParams } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, ChevronDown, ChevronUp, AlertCircle, Info } from "lucide-react";
import { PublicSurvey } from "@workspace/api-client-react";
import { toast } from "sonner";

export default function PublicSurveyPage() {
  const params = useParams<{ token: string }>();
  
  const [survey, setSurvey] = useState<PublicSurvey | null>(null);
  const [status, setStatus] = useState<'loading' | 'idle' | 'submitting' | 'success' | 'error'>('loading');
  const [answers, setAnswers] = useState<Record<number, any>>({});
  
  const [showRespondent, setShowRespondent] = useState(false);
  const [respondentName, setRespondentName] = useState("");
  const [respondentId, setRespondentId] = useState("");

  useEffect(() => {
    const fetchSurvey = async () => {
      try {
        const res = await fetch(`/api/public/surveys/${params.token}`);
        if (!res.ok) throw new Error("Survey not found");
        const data = await res.json();
        setSurvey(data);
        setStatus('idle');
      } catch (err) {
        setStatus('error');
      }
    };
    fetchSurvey();
  }, [params.token]);

  const handleAnswer = (questionId: number, value: any) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const submitResponse = async () => {
    if (!survey) return;
    
    // Validate required questions
    const missing = survey.questions.filter(q => q.required && answers[q.id] === undefined);
    if (missing.length > 0) {
      toast.error("Please answer all required questions before submitting.");
      return;
    }

    setStatus('submitting');
    try {
      const payload = {
        respondentName: respondentName || undefined,
        respondentId: respondentId || undefined,
        answers: Object.entries(answers).map(([qid, val]) => ({ questionId: Number(qid), value: val }))
      };

      const res = await fetch(`/api/public/surveys/${params.token}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!res.ok) throw new Error("Failed to submit");
      setStatus('success');
    } catch (err) {
      toast.error("An error occurred while submitting your feedback.");
      setStatus('idle');
    }
  };

  // Success State
  if (status === 'success') {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-card p-10 rounded-[2rem] shadow-sm border border-border max-w-md w-full text-center space-y-6">
          <img src="/aau-logo.png" alt="AAU Logo" className="h-20 mx-auto opacity-90" onError={(e) => e.currentTarget.style.display='none'} />
          <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto text-green-600 mb-2">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-serif font-bold text-foreground">Thank You!</h2>
          <p className="text-muted-foreground text-lg">Your feedback has been successfully submitted. We deeply appreciate your input.</p>
        </div>
      </div>
    );
  }

  // Error / Closed State
  if (status === 'error' || (!survey && status !== 'loading')) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center p-6 font-sans">
        <div className="bg-card p-10 rounded-[2rem] shadow-sm border border-border max-w-md w-full text-center space-y-6">
          <img src="/aau-logo.png" alt="AAU Logo" className="h-20 mx-auto opacity-90" onError={(e) => e.currentTarget.style.display='none'} />
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto text-destructive mb-2">
            <AlertCircle className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Survey Unavailable</h2>
          <p className="text-muted-foreground text-lg">This feedback form is currently closed or the link provided is invalid.</p>
        </div>
      </div>
    );
  }

  // Loading State
  if (status === 'loading' || !survey) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center py-16 px-4 space-y-8">
        <Skeleton className="h-20 w-48 mb-4 rounded-xl" />
        <Skeleton className="h-40 w-full max-w-2xl rounded-2xl" />
        <Skeleton className="h-72 w-full max-w-2xl rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col items-center py-8 px-4 sm:px-6 md:py-16 font-sans text-foreground">
      {/* Header */}
      <div className="w-full max-w-2xl mb-8 text-center sm:text-left">
        <img src="/aau-logo.png" alt="AAU Logo" className="h-16 mx-auto sm:mx-0 mb-8 opacity-95" onError={(e) => e.currentTarget.style.display='none'} />
        
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground mb-3 leading-tight">
          {survey.title}
        </h1>
        
        {survey.workshopTitle && (
          <div className="inline-flex items-center gap-2 bg-secondary/10 text-secondary-foreground font-semibold px-4 py-2 rounded-lg mb-4 text-sm">
            <Info className="w-4 h-4 text-secondary" /> {survey.workshopTitle}
          </div>
        )}
        
        {survey.description && (
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed mt-2">
            {survey.description}
          </p>
        )}
      </div>

      {/* Questions */}
      <div className="w-full max-w-2xl space-y-6 sm:space-y-8 mb-10">
        {survey.questions.map((q, idx) => (
          <Card key={q.id} className="w-full border-border/80 shadow-sm rounded-2xl overflow-hidden bg-card transition-shadow hover:shadow-md">
            <div className="h-2 w-full bg-secondary"></div>
            <CardContent className="p-6 sm:p-8">
              <Label className="text-lg sm:text-xl font-semibold text-foreground leading-snug mb-5 sm:mb-6 block">
                {idx + 1}. {q.text} {q.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              
              {q.type === 'scale' && (
                <div className="space-y-4">
                  <div className="flex justify-between gap-2 sm:gap-4">
                    {[1, 2, 3, 4, 5].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleAnswer(q.id, val)}
                        className={`flex-1 py-4 sm:py-6 rounded-xl border-2 font-bold text-xl sm:text-2xl transition-all ${
                          answers[q.id] === val 
                            ? 'border-primary bg-primary text-primary-foreground shadow-md transform scale-[1.02]' 
                            : 'border-border/80 bg-background text-foreground hover:border-primary/40 hover:bg-primary/5'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm text-muted-foreground font-semibold px-1">
                    <span>1 = Very Poor</span>
                    <span>5 = Excellent</span>
                  </div>
                </div>
              )}

              {q.type === 'yesno' && (
                <div className="flex gap-4 sm:gap-6">
                  {['Yes', 'No'].map(val => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => handleAnswer(q.id, val)}
                      className={`flex-1 py-5 sm:py-6 rounded-xl border-2 font-bold text-xl transition-all ${
                        answers[q.id] === val 
                          ? 'border-primary bg-primary text-primary-foreground shadow-md transform scale-[1.02]' 
                          : 'border-border/80 bg-background text-foreground hover:border-primary/40 hover:bg-primary/5'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              )}

              {q.type === 'text' && (
                <Textarea
                  placeholder="Type your response here..."
                  value={answers[q.id] || ''}
                  onChange={(e) => handleAnswer(q.id, e.target.value)}
                  className="min-h-[140px] text-base p-4 rounded-xl resize-y bg-background focus-visible:ring-primary focus-visible:ring-2 border-border/80"
                />
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Optional Respondent Details */}
      <div className="w-full max-w-2xl bg-card border border-border/80 rounded-2xl overflow-hidden shadow-sm mb-10 transition-all">
        <button 
          type="button"
          onClick={() => setShowRespondent(!showRespondent)}
          className="w-full px-6 py-5 flex items-center justify-between text-foreground font-semibold hover:bg-muted/30 transition-colors text-lg"
        >
          <span>Add your details (Optional)</span>
          {showRespondent ? <ChevronUp className="w-6 h-6 text-muted-foreground" /> : <ChevronDown className="w-6 h-6 text-muted-foreground" />}
        </button>
        
        {showRespondent && (
          <div className="px-6 pb-8 pt-4 space-y-5 border-t border-border/30 bg-background/50">
            <div className="space-y-2">
              <Label htmlFor="r-name" className="text-foreground text-base">Full Name</Label>
              <Input 
                id="r-name" 
                placeholder="e.g. Jane Doe" 
                value={respondentName} 
                onChange={e => setRespondentName(e.target.value)} 
                className="bg-background h-12 text-base rounded-xl border-border/80 focus-visible:ring-primary"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="r-id" className="text-foreground text-base">Student ID</Label>
              <Input 
                id="r-id" 
                placeholder="e.g. 20241001" 
                value={respondentId} 
                onChange={e => setRespondentId(e.target.value)} 
                className="bg-background h-12 text-base rounded-xl border-border/80 focus-visible:ring-primary"
              />
            </div>
          </div>
        )}
      </div>

      {/* Submit Button */}
      <Button 
        size="lg" 
        onClick={submitResponse} 
        disabled={status === 'submitting'}
        className="w-full max-w-2xl py-7 text-xl font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-70 disabled:cursor-not-allowed"
      >
        {status === 'submitting' ? 'Submitting Feedback...' : 'Submit Feedback'}
      </Button>

      <p className="mt-10 text-xs text-muted-foreground/60 text-center uppercase tracking-widest font-semibold pb-8">
        Academic Advising Unit Platform
      </p>
    </div>
  );
}
