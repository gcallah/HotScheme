;; Procedures, recursion and closures
;; Includes regression tests for the recursion, closure and let bugs fixed
;; in December 2026.

;; lambda
((lambda (x y) (* x y)) 6 7)
;=> 42
(define square (lambda (x) (* x x)))
(square 12)
;=> 144
(map square '(1 2 3))
;=> ( 1 4 9 )

;; recursion
(define fact (lambda (n) (if (< n 2) 1 (* n (fact (- n 1))))))
(fact 10)
;=> 3628800
(define fib (lambda (n) (if (< n 2) n (+ (fib (- n 1)) (fib (- n 2))))))
(fib 20)
;=> 6765
(define sum-to (lambda (n) (if (< n 1) 0 (+ (sum-to (- n 1)) n))))
(sum-to 100)
;=> 5050
(define count-down (lambda (n) (if (< n 1) '() (cons n (count-down (- n 1))))))
(count-down 5)
;=> ( 5 4 3 2 1 )
(define deep (lambda (n) (if (< n 1) 0 (+ 1 (deep (- n 1))))))
(deep 2000)
;=> 2000

;; let inside recursion
(define fib2 (lambda (n)
  (if (< n 2)
      n
      (let ((a (fib2 (- n 1))) (b (fib2 (- n 2)))) (+ a b)))))
(fib2 15)
;=> 610

;; mutual recursion through globals
(define my-even? (lambda (n) (if (< n 1) #t (my-odd? (- n 1)))))
(define my-odd? (lambda (n) (if (< n 1) #f (my-even? (- n 1)))))
(my-even? 10)
;=> #t

;; closures
(define adder (lambda (n) (lambda (x) (+ x n))))
(define add5 (adder 5))
(define add10 (adder 10))
(add5 1)
;=> 6
(add10 1)
;=> 11
(add5 1)
;=> 6
(define compose (lambda (f g) (lambda (x) (f (g x)))))
((compose car cdr) '(1 2 3))
;=> 2
((compose square square) 3)
;=> 81

;; closures with state
(define make-counter (lambda () (let ((n 0)) (lambda () (begin (set! n (+ n 1)) n)))))
(define tick (make-counter))
(define tock (make-counter))
(tick)
(tick)
;=> 2
(tock)
;=> 1
(tick)
;=> 3

;; procedures as arguments
(define apply-twice (lambda (f x) (f (f x))))
(apply-twice square 3)
;=> 81
(apply-twice cdr '(1 2 3))
;=> ( 3 )

;; redefinition replaces the old value
(define g (lambda () 1))
(define g (lambda () 2))
(g)
;=> 2

;; a do loop inside a procedure sees the procedure's parameters
(define sum-squares (lambda (n) (do ((i 1 (+ i 1)) (s 0 (+ s (* i i)))) ((> i n) s))))
(sum-squares 3)
;=> 14

;; errors
(undefined-procedure 1)
;error: Symbol not found: undefined-procedure
(5 3)
;error: Arg not a function
;bug: a define inside a procedure body should be local, but it creates a global
(define make-local (lambda () (begin (define local-only 1) local-only)))
(make-local)
(procedure? local-only)
;error: Symbol not found
