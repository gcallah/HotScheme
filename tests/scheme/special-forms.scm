;; Special forms

;; if
(if #t 'yes 'no)
;=> yes
(if #f 'yes 'no)
;=> no
(if (> 3 2) 'bigger 'smaller)
;=> bigger
(if 0 'yes 'no)
;=> yes
(if '() 'yes 'no)
;=> no

;; cond
(cond ((< 5 0) 'negative) ((> 5 0) 'positive) (else 'zero))
;=> positive
(cond ((< 0 0) 'negative) ((> 0 0) 'positive) (else 'zero))
;=> zero
(cond ((> 1 0) 'a 'b))
;=> b

;; case
(case (* 2 3) ((2 3 5 7) 'prime) ((1 4 6 8 9) 'composite))
;=> composite
(case 1 ((1) 'one) (else 'other))
;=> one
(case 9 ((1) 'one) (else 'other))
;=> other

;; and, or
(and #t #t)
;=> #t
(and #t #f)
;=> #f
(or #f #t)
;=> #t
(or #f #f)
;=> #f
;bug: and should return its last value, not #t
(and 1 2)
;=> 2
;bug: or should return the first true value, not #t
(or #f 3)
;=> 3
;bug: (and) with no arguments should be #t
(and)
;=> #t

;; begin
(begin 1 2 3)
;=> 3
(begin (define b1 5) (* b1 2))
;=> 10

;; define and set!
(define x 10)
;=> 10
x
;=> 10
(set! x 11)
;=> 11
x
;=> 11
(define x 20)
x
;=> 20
(set! undefined-var 1)
;error: Symbol not found: undefined-var

;; let
(let ((a 3) (b 4)) (+ (* a a) (* b b)))
;=> 25
(let ((x (* 2 3)) (y (+ 1 1))) (* x y))
;=> 12
(let ((x 1) (y 2) (z 3) (w 4)) (+ x y z w))
;=> 10
(let ((x 1)) (let ((y (+ x 1))) (* x y)))
;=> 2
(let () 5)
;=> 5
(define outer 1)
(let ((outer 2)) outer)
;=> 2
outer
;=> 1

;; letrec
(letrec ((ev? (lambda (n) (if (< n 1) #t (od? (- n 1)))))
         (od? (lambda (n) (if (< n 1) #f (ev? (- n 1))))))
  (ev? 10))
;=> #t
(letrec ((a 1) (b 2) (c 3)) (* a b c))
;=> 6

;; do
(do ((i 0 (+ i 1)) (p 1 (* p 2))) ((> i 9) p))
;=> 1024
(do ((i 0 (+ i 1)) (a 0 b) (b 1 (+ a b))) ((> i 9) a))
;=> 55
(define total 0)
(do ((i 1 (+ i 1))) ((> i 4) total) (set! total (+ total i)))
;=> 10

;; quote
(quote a)
;=> a
''a
;=> ( quote a )
