;; Equality and type predicates

;; equal? compares structure
(equal? '(1 (2 3)) '(1 (2 3)))
;=> #t
(equal? '(1 2) '(1 3))
;=> #f
(equal? "ab" "ab")
;=> #t
(equal? 'a 'a)
;=> #t
(equal? 'a 'b)
;=> #f

;; eqv? compares numbers and identity
(eqv? 2 2)
;=> #t
(eqv? 2 (+ 1 1))
;=> #t
(eqv? 1.5 1.5)
;=> #t
(eqv? 2 3)
;=> #f
;bug: eqv? should be #t for the same symbol
(eqv? 'a 'a)
;=> #t

;; eq? compares identity
(eq? '() '())
;=> #t
(define lst '(1 2))
(eq? lst lst)
;=> #t
;bug: eq? should be #t for the same symbol
(eq? 'a 'a)
;=> #t
(eq? 'a 'b)
;=> #f

;; type predicates
(symbol? 'a)
;=> #t
(symbol? "a")
;=> #f
(string? "a")
;=> #t
(string? 'a)
;=> #f
(char? #\a)
;=> #t
(char? "a")
;=> #f
(vector? #(1 2))
;=> #t
(vector? '(1 2))
;=> #f
(procedure? car)
;=> #t
(procedure? (lambda (x) x))
;=> #t
(procedure? 'car)
;=> #f
(null? '())
;=> #t
